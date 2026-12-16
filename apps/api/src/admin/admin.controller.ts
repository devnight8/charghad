import { validShipping } from '@charghad/shared';
import { BadRequestException } from '@nestjs/common';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Request,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AccountingSyncStatus,
  OrderStatus,
  ProductStatus,
  ReturnRequestStatus,
  ReviewStatus,
  TicketStatus,
  UserRole,
  WalletTxType,
} from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { cardSettings } from '../payments/card';
import { AdminAlertService } from '../sms/admin-alert.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { displayAccountPhone, PREVIEW_PAGE_EDITOR, PREVIEW_PAGE_SETTING_KEYS } from '../auth/preview-admin';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizePreviewHtml, validatePreviewSlug, validatePreviewUrls } from './preview-content';
import {
  AdjustWalletDto,
  AdminReplyTicketDto,
  BulkUpdateVariantsDto,
  CreateAttributeDto,
  CreateAttributeValueDto,
  CreateBannerDto,
  CreateCouponDto,
  CreateRedirectDto,
  CreateVideoTestimonialDto,
  UpdateBannerDto,
  UpdateProductSeoDto,
  UpdateReturnRequestDto,
  UpdateTicketStatusDto,
  UpdateUserRoleDto,
  UpdateVideoTestimonialDto,
  UpsertBlogPostDto,
  UpsertCategoryAdminDto,
  UpsertSiteSettingDto,
} from './dto/admin.dto';

interface AuthReq {
  user: { userId: string; phone?: string; role: UserRole; previewPageEditor?: boolean };
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminAlerts: AdminAlertService,
  ) {}

  private async logAction(
    req: AuthReq,
    action: string,
    entityType: string,
    entityId: string | null,
    details: string,
  ) {
    try {
      const actor = await this.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { firstName: true, lastName: true, phone: true },
      });
      const actorName =
        [actor?.firstName, actor?.lastName].filter(Boolean).join(' ') ||
        actor?.phone ||
        'مدیر سیستم';
      await this.prisma.auditLog.create({
        data: {
          actorId: req.user.userId,
          actorName,
          action,
          entityType,
          entityId,
          details,
        },
      });
    } catch {
      // Audit logging should never block primary operations
    }
  }

  @Get('stats')
  @ApiOperation({ summary: '[Admin] Get live store KPIs from PostgreSQL' })
  async getStats() {
    const [
      totalProducts,
      lowStockProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      pendingReviews,
      openReturns,
      openTickets,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.product.count({ where: { status: ProductStatus.PUBLISHED } }),
      this.prisma.product.count({
        where: { status: ProductStatus.PUBLISHED, totalStock: { lte: 3 } },
      }),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
      this.prisma.order.count(),
      this.prisma.order.count({
        where: {
          status: {
            in: [
              OrderStatus.PENDING_PAYMENT,
              OrderStatus.PAID,
              OrderStatus.PROCESSING,
            ],
          },
        },
      }),
      this.prisma.review.count({ where: { status: ReviewStatus.PENDING } }),
      this.prisma.returnRequest.count({
        where: { status: ReturnRequestStatus.PENDING },
      }),
      this.prisma.supportTicket.count({
        where: { status: TicketStatus.OPEN },
      }),
      this.prisma.order.aggregate({
        where: { status: { not: OrderStatus.CANCELLED } },
        _sum: { totalAmount: true },
      }),
    ]);

    const totalRevenue = revenueAgg._sum.totalAmount ?? 0;
    const avgOrderValue =
      totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    return {
      totalRevenue,
      avgOrderValue,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      pendingReviews,
      openReturns,
      openTickets,
    };
  }

  @Get('analytics')
  @ApiOperation({ summary: '[Admin] Sales chart series, top sizes & low stock variants' })
  async getAnalytics() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [recentOrders, lowStockVariants, topProducts] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          status: { not: OrderStatus.CANCELLED },
        },
        select: { createdAt: true, totalAmount: true, items: true },
      }),
      this.prisma.productVariant.findMany({
        where: { stock: { lte: 3 }, isActive: true },
        orderBy: { stock: 'asc' },
        take: 12,
        include: {
          product: { select: { id: true, title: true, slug: true } },
          attributes: { include: { attributeValue: true } },
        },
      }),
      this.prisma.product.findMany({
        where: { status: ProductStatus.PUBLISHED },
        orderBy: [{ soldCount: 'desc' }, { ratingAvg: 'desc' }],
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          basePrice: true,
          soldCount: true,
          totalStock: true,
        },
      }),
    ]);

    // Build 7-day buckets
    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: d.toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }

    const sizeCounter = new Map<string, number>();
    for (const o of recentOrders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const bucket = dailyMap.get(key);
      if (bucket) {
        bucket.revenue += o.totalAmount;
        bucket.orders += 1;
      }
      for (const item of o.items) {
        const label = item.variantLabelSnapshot || 'استاندارد';
        sizeCounter.set(label, (sizeCounter.get(label) || 0) + item.quantity);
      }
    }

    const topSizes = Array.from(sizeCounter.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      dailySales: Array.from(dailyMap.values()),
      lowStockVariants: lowStockVariants.map((v) => ({
        id: v.id,
        sku: v.sku,
        stock: v.stock,
        price: v.price,
        productTitle: v.product.title,
        productSlug: v.product.slug,
        variantLabel: v.attributes.map((a) => a.attributeValue.label).join(' / ') || 'تک‌سایز',
      })),
      topProducts,
      topSizes,
    };
  }

  // ==========================================
  // BULK VARIANT STOCK & PRICE EDITOR
  // ==========================================
  @Get('variants')
  @ApiOperation({ summary: '[Admin] List all product variants for bulk stock/price editor' })
  async listVariants() {
    const variants = await this.prisma.productVariant.findMany({
      orderBy: [{ product: { title: 'asc' } }, { sku: 'asc' }],
      take: 300,
      include: {
        product: { select: { id: true, title: true, slug: true } },
        attributes: { include: { attributeValue: true } },
      },
    });
    return variants.map((v) => ({
      id: v.id,
      productId: v.productId,
      productTitle: v.product.title,
      productSlug: v.product.slug,
      sku: v.sku,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      stock: v.stock,
      variantLabel: v.attributes.map((a) => a.attributeValue.label).join(' / ') || 'تک‌سایز',
    }));
  }

  @Patch('variants/bulk')
  @ApiOperation({ summary: '[Admin] Bulk update variant prices & stock counts' })
  async bulkUpdateVariants(@Request() req: AuthReq, @Body() dto: BulkUpdateVariantsDto) {
    const affectedProductIds = new Set<string>();

    await this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        const updated = await tx.productVariant.update({
          where: { id: item.id },
          data: {
            price: item.price,
            compareAtPrice: item.compareAtPrice ?? null,
            stock: item.stock,
          },
          select: { productId: true },
        });
        affectedProductIds.add(updated.productId);
      }

      for (const productId of affectedProductIds) {
        const vars = await tx.productVariant.findMany({
          where: { productId, isActive: true },
          select: { stock: true, price: true },
        });
        const totalStock = vars.reduce((s, v) => s + v.stock, 0);
        const minPrice = vars.length > 0 ? Math.min(...vars.map((v) => v.price)) : undefined;
        await tx.product.update({
          where: { id: productId },
          data: {
            totalStock,
            ...(minPrice !== undefined ? { basePrice: minPrice } : {}),
          },
        });
      }
    });

    await this.logAction(
      req,
      'BULK_STOCK_UPDATE',
      'PRODUCT',
      null,
      `ویرایش گروهی ${dto.items.length} تنوع محصول (قیمت و موجودی)`,
    );

    return { updatedCount: dto.items.length, affectedProducts: affectedProductIds.size };
  }

  @Patch('products/:id/seo')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Update product quick fields & SEO metadata' })
  async updateProductSeo(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpdateProductSeoDto,
  ) {
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.basePrice !== undefined ? { basePrice: dto.basePrice } : {}),
        ...(dto.compareAtPrice !== undefined ? { compareAtPrice: dto.compareAtPrice } : {}),
        ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
        ...(dto.seoDescription !== undefined ? { seoDescription: dto.seoDescription } : {}),
        ...(dto.isSpecialOffer !== undefined ? { isSpecialOffer: dto.isSpecialOffer } : {}),
      },
    });
    await this.logAction(
      req,
      'PRODUCT_SEO_UPDATED',
      'PRODUCT',
      id,
      `بروزرسانی سئو/اطلاعات محصول: ${product.title}`,
    );
    return product;
  }

  @Get('products')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] List all products with details for catalog management' })
  listAdminProducts() {
    return this.prisma.product.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
        variants: {
          orderBy: { createdAt: 'asc' },
          include: {
            attributes: {
              include: { attributeValue: { include: { attribute: true } } },
            },
          },
        },
      },
    });
  }

  // ==========================================
  // ORDERS, CUSTOMERS, REVIEWS, COUPONS
  // ==========================================
  @Get('costs')
  @Roles(UserRole.ADMIN)
  costs() {
    return this.prisma.orderCost.findMany();
  }

  @Post('costs/:id')
  @Roles(UserRole.ADMIN)
  async saveCost(@Param('id') orderId: string, @Body('amount') amount: number) {
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 2147483647) {
      throw new BadRequestException('هزینه معتبر نیست');
    }
    await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    return this.prisma.orderCost.upsert({ where: { orderId }, create: { orderId, amount }, update: { amount } });
  }

  @Get('orders')
  @ApiOperation({ summary: '[Admin] List all store orders with customer & items' })
  listOrders() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        user: { select: { id: true, phone: true, firstName: true, lastName: true } },
        items: true,
        payments: true,
      },
    });
  }

  @Get('customers')
  @ApiOperation({ summary: '[Admin] List registered customers with order counts, wallet & role' })
  async listCustomers() {
    const customers = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        walletBalance: true,
        loyaltyPoints: true,
        recommendedSize: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
    });
    return customers.map((customer) => ({ ...customer, phone: displayAccountPhone(customer.phone) }));
  }

  @Patch('users/:id/role')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '[Admin] Update user RBAC role (CUSTOMER / STAFF / ADMIN)' })
  async updateUserRole(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { role: dto.role },
      select: { id: true, phone: true, role: true },
    });
    await this.logAction(
      req,
      'USER_ROLE_CHANGED',
      'USER',
      id,
      `تغییر نقش کاربر ${user.phone} به ${dto.role}`,
    );
    return user;
  }

  @Post('users/:id/wallet')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '[Admin] Credit or debit customer wallet' })
  async adjustUserWallet(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: AdjustWalletDto,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { walletBalance: { increment: dto.amount } },
        select: { id: true, phone: true, walletBalance: true },
      });
      await tx.walletTransaction.create({
        data: {
          userId: id,
          amount: dto.amount,
          type: dto.amount >= 0 ? WalletTxType.CREDIT : WalletTxType.DEBIT,
          description: dto.description,
        },
      });
      return updated;
    });
    await this.logAction(
      req,
      'WALLET_ADJUSTED',
      'USER',
      id,
      `تغییر کیف پول ${result.phone} به مبلغ ${dto.amount.toLocaleString('fa-IR')} تومان (${dto.description})`,
    );
    return result;
  }

  @Get('reviews')
  @ApiOperation({ summary: '[Admin] List all customer reviews for moderation' })
  listReviews() {
    return this.prisma.review.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        product: { select: { id: true, title: true, slug: true } },
        user: { select: { phone: true, firstName: true, lastName: true } },
      },
    });
  }

  @Get('coupons')
  @ApiOperation({ summary: '[Admin] List all discount coupons' })
  listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post('coupons')
  @ApiOperation({ summary: '[Admin] Create a new discount coupon' })
  async createCoupon(@Request() req: AuthReq, @Body() dto: CreateCouponDto) {
    const coupon = await this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        type: dto.type,
        value: dto.value,
        minOrderAmount: dto.minOrderAmount,
        maxDiscount: dto.maxDiscount,
        usageLimit: dto.usageLimit,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        isActive: true,
      },
    });
    await this.logAction(req, 'COUPON_CREATED', 'COUPON', coupon.id, `ایجاد کد تخفیف ${coupon.code}`);
    return coupon;
  }

  @Delete('coupons/:id')
  @ApiOperation({ summary: '[Admin] Delete a discount coupon' })
  async deleteCoupon(@Request() req: AuthReq, @Param('id') id: string) {
    const coupon = await this.prisma.coupon.delete({ where: { id } });
    await this.logAction(req, 'COUPON_DELETED', 'COUPON', id, `حذف کد تخفیف ${coupon.code}`);
    return coupon;
  }

  // ==========================================
  // RETURNS & SIZE EXCHANGES (RMA)
  // ==========================================
  @Get('returns')
  @ApiOperation({ summary: '[Admin] List all return & size-exchange requests' })
  listReturns() {
    return this.prisma.returnRequest.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        user: { select: { id: true, phone: true, firstName: true, lastName: true } },
        order: { select: { id: true, orderNumber: true, totalAmount: true } },
      },
    });
  }

  @Patch('returns/:id')
  @ApiOperation({ summary: '[Admin] Approve/Reject return request & optional wallet refund' })
  async updateReturn(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpdateReturnRequestDto,
  ) {
    const existing = await this.prisma.returnRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('درخواست مرجوعی یافت نشد.');

    if (dto.refundToWalletAmount && dto.refundToWalletAmount > 0 && req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('بازگشت وجه به کیف پول فقط توسط مدیر کل مجاز است.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.refundToWalletAmount && dto.refundToWalletAmount > 0) {
        const refundRef = `rma:${existing.id}`;
        const alreadyRefunded = await tx.walletTransaction.findFirst({
          where: {
            userId: existing.userId,
            type: WalletTxType.REFUND,
            referenceId: { in: [refundRef, existing.orderId] },
          },
          select: { id: true },
        });
        if (alreadyRefunded) {
          throw new BadRequestException('بازگشت وجه برای این درخواست مرجوعی قبلاً انجام شده است.');
        }
        await tx.user.update({
          where: { id: existing.userId },
          data: { walletBalance: { increment: dto.refundToWalletAmount } },
        });
        await tx.walletTransaction.create({
          data: {
            userId: existing.userId,
            amount: dto.refundToWalletAmount,
            type: WalletTxType.REFUND,
            description: `بازگشت وجه بابت درخواست مرجوعی`,
            referenceId: refundRef,
          },
        });
      }
      const rma = await tx.returnRequest.update({
        where: { id },
        data: {
          status: dto.status,
          adminNote: dto.adminNote,
        },
      });
      return rma;
    });

    await this.logAction(
      req,
      'RETURN_UPDATED',
      'RETURN',
      id,
      `تغییر وضعیت درخواست مرجوعی/تعویض به ${dto.status}`,
    );
    return updated;
  }

  // ==========================================
  // SUPPORT TICKETS
  // ==========================================
  @Get('tickets')
  @ApiOperation({ summary: '[Admin] List all customer support tickets' })
  listTickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      include: {
        user: { select: { id: true, phone: true, firstName: true, lastName: true } },
        order: { select: { id: true, orderNumber: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  @Post('tickets/:id/reply')
  @ApiOperation({ summary: '[Admin] Reply to a customer support ticket' })
  async replyTicket(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: AdminReplyTicketDto,
  ) {
    const msg = await this.prisma.$transaction(async (tx) => {
      const created = await tx.supportTicketMessage.create({
        data: {
          ticketId: id,
          senderRole: 'ADMIN',
          senderName: 'پشتیبانی حجاب‌سرای چارقد',
          body: dto.body,
        },
      });
      await tx.supportTicket.update({
        where: { id },
        data: { status: TicketStatus.ANSWERED },
      });
      return created;
    });
    await this.logAction(req, 'TICKET_REPLIED', 'TICKET', id, `پاسخ به تیکت پشتیبانی`);
    return msg;
  }

  @Patch('tickets/:id/status')
  @ApiOperation({ summary: '[Admin] Change support ticket status' })
  updateTicketStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.prisma.supportTicket.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  // ==========================================
  // CMS BANNERS & 301 SEO REDIRECTS
  // ==========================================
  @Get('banners')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] List homepage CMS banners' })
  listBanners() {
    return this.prisma.banner.findMany({ orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }] });
  }

  @Post('banners')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Create a homepage CMS banner' })
  async createBanner(@Request() req: AuthReq, @Body() dto: CreateBannerDto) {
    if (req.user.previewPageEditor) validatePreviewUrls(dto.ctaUrl, dto.imageUrl, dto.mobileImageUrl);
    const lastBanner = await this.prisma.banner.findFirst({
      where: { placement: dto.placement },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const banner = await this.prisma.banner.create({
      data: {
        placement: dto.placement,
        title: dto.title,
        subtitle: dto.subtitle,
        ctaText: dto.ctaText,
        ctaUrl: dto.ctaUrl,
        imageUrl: dto.imageUrl,
        mobileImageUrl: dto.mobileImageUrl,
        sortOrder: dto.sortOrder ?? (lastBanner?.sortOrder ?? -10) + 10,
        isActive: dto.isActive ?? true,
      },
    });
    await this.logAction(req, 'BANNER_CREATED', 'CMS', banner.id, `ایجاد بنر جدید: ${dto.title || dto.placement}`);
    return banner;
  }

  @Patch('banners/:id')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Update a homepage CMS banner' })
  async updateBanner(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpdateBannerDto,
  ) {
    if (req.user.previewPageEditor) validatePreviewUrls(dto.ctaUrl, dto.imageUrl, dto.mobileImageUrl);
    const banner = await this.prisma.banner.update({
      where: { id },
      data: dto,
    });
    await this.logAction(req, 'BANNER_UPDATED', 'CMS', id, `بروزرسانی بنر: ${banner.title || id}`);
    return banner;
  }

  @Delete('banners/:id')
  @ApiOperation({ summary: '[Admin] Delete a CMS banner' })
  async deleteBanner(@Request() req: AuthReq, @Param('id') id: string) {
    const b = await this.prisma.banner.delete({ where: { id } });
    await this.logAction(req, 'BANNER_DELETED', 'CMS', id, `حذف بنر ${b.title || id}`);
    return b;
  }

  @Get('redirects')
  @ApiOperation({ summary: '[Admin] List 301 SEO redirects' })
  listRedirects() {
    return this.prisma.seoRedirect.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post('redirects')
  @ApiOperation({ summary: '[Admin] Create a 301 SEO redirect' })
  async createRedirect(@Request() req: AuthReq, @Body() dto: CreateRedirectDto) {
    const r = await this.prisma.seoRedirect.create({
      data: {
        fromPath: dto.fromPath.startsWith('/') ? dto.fromPath : `/${dto.fromPath}`,
        toPath: dto.toPath.startsWith('/') ? dto.toPath : `/${dto.toPath}`,
        statusCode: dto.statusCode ?? 301,
      },
    });
    await this.logAction(req, 'REDIRECT_CREATED', 'REDIRECT', r.id, `ریدایرکت ${r.fromPath} -> ${r.toPath}`);
    return r;
  }

  @Delete('redirects/:id')
  @ApiOperation({ summary: '[Admin] Delete a 301 SEO redirect' })
  deleteRedirect(@Param('id') id: string) {
    return this.prisma.seoRedirect.delete({ where: { id } });
  }

  // ==========================================
  // AUDIT LOGS & PARSIK SYNC MONITOR
  // ==========================================
  @Get('audit-logs')
  @ApiOperation({ summary: '[Admin] List recent admin audit logs' })
  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Post('parsik-sync/:orderId/retry')
  @ApiOperation({ summary: '[Admin] Queue an order for Parsik Accounting sync retry' })
  async retryParsikSync(@Request() req: AuthReq, @Param('orderId') orderId: string) {
    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: { accountingSyncStatus: AccountingSyncStatus.PENDING },
      select: { id: true, orderNumber: true, accountingSyncStatus: true },
    });
    await this.logAction(
      req,
      'PARSIK_SYNC_QUEUED',
      'ORDER',
      orderId,
      `ارسال مجدد سفارش ${order.orderNumber} به صف همگام‌سازی پارسیک حساب`,
    );
    return order;
  }

  // ==========================================
  // FULL SITE SETTINGS & GLOBAL SEO STUDIO
  // ==========================================
  @Get('settings')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Get all global site & SEO settings' })
  async getAllSettings(@Request() req: AuthReq) {
    const where = req.user.previewPageEditor
      ? { key: { in: PREVIEW_PAGE_SETTING_KEYS } }
      : req.user.role !== UserRole.ADMIN
        ? { key: { notIn: ['cardTransfer', 'adminAlerts'] } }
        : undefined;
    const rows = await this.prisma.siteSetting.findMany({ where });
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map;
  }

  @Patch('settings')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Save a global site or SEO setting section' })
  async saveSetting(@Request() req: AuthReq, @Body() dto: UpsertSiteSettingDto) {
    if (req.user.previewPageEditor && (
      !PREVIEW_PAGE_SETTING_KEYS.includes(dto.key)
      || Object.values(dto.value).some((value) => typeof value !== 'string')
      || JSON.stringify(dto.value).length > 32_000
    )) {
      throw new ForbiddenException('در نسخهٔ تستی فقط ویرایش متن صفحه‌ها در دسترس است.');
    }
    if (dto.key === 'cardTransfer') {
      if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException();
      dto.value = cardSettings(dto.value);
    }
    if (dto.key === 'adminAlerts' && req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException();
    }
    if (dto.key === 'shipping' && !validShipping(dto.value)) {
      throw new BadRequestException('حداقل یک روش فعال و مبلغ معتبر برای ارسال تعیین کنید.');
    }
    const saved = await this.prisma.siteSetting.upsert({
      where: { key: dto.key },
      update: { value: dto.value as object },
      create: { key: dto.key, value: dto.value as object },
    });
    await this.logAction(
      req,
      'SITE_SETTING_UPDATED',
      'SETTINGS',
      dto.key,
      `بروزرسانی تنظیمات بخش ${dto.key}`,
    );
    return saved;
  }

  @Post('alerts/test')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '[Admin] Send a test alert to configured Telegram / Bale / SMS channels' })
  testAdminAlert() {
    return this.adminAlerts.notify(
      'test',
      '🔔 پیام تست اطلاع‌رسانی فوری حجاب‌سرای چارقد — اتصال با موفقیت برقرار است.',
    );
  }

  // ==========================================
  // CATEGORIES & CATEGORY SEO CRUD
  // ==========================================
  @Get('categories')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] List all categories with SEO fields' })
  listCategories() {
    return this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: true } } },
    });
  }

  @Post('categories')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Create a new category with SEO metadata' })
  async createCategory(@Request() req: AuthReq, @Body() dto: UpsertCategoryAdminDto) {
    if (dto.seoCanonical?.trim()) {
      const c = dto.seoCanonical.trim();
      const validCanonical = (c.startsWith('/') && !c.startsWith('//')) || /^https:\/\/[^\s]+$/i.test(c);
      if (!validCanonical) {
        throw new BadRequestException('لینک Canonical باید با / یا https:// شروع شود.');
      }
    }
    if (req.user.previewPageEditor) {
      validatePreviewSlug(dto.slug);
      validatePreviewUrls(dto.imageUrl);
    }
    const safeDescription = req.user.previewPageEditor && typeof dto.description === 'string'
      ? sanitizePreviewHtml(dto.description)
      : dto.description;
    const cat = await this.prisma.category.create({
      data: {
        name: dto.name,
        slug: dto.slug.trim().toLowerCase(),
        parentId: dto.parentId || null,
        imageUrl: dto.imageUrl,
        badgeText: dto.badgeText,
        description: safeDescription,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        seoH1: dto.seoH1 || null,
        seoFocusKeyword: dto.seoFocusKeyword || null,
        seoCanonical: dto.seoCanonical || null,
        seoNoIndex: dto.seoNoIndex ?? false,
        seoFaqs: dto.seoFaqs !== undefined ? (dto.seoFaqs as object) : undefined,
        isFeatured: dto.isFeatured ?? false,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
    await this.logAction(req, 'CATEGORY_CREATED', 'CATEGORY', cat.id, `ایجاد دسته‌بندی ${cat.name}`);
    return cat;
  }

  @Patch('categories/:id')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Update category & its SEO metadata' })
  async updateCategory(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpsertCategoryAdminDto,
  ) {
    if (dto.seoCanonical?.trim()) {
      const c = dto.seoCanonical.trim();
      const validCanonical = (c.startsWith('/') && !c.startsWith('//')) || /^https:\/\/[^\s]+$/i.test(c);
      if (!validCanonical) {
        throw new BadRequestException('لینک Canonical باید با / یا https:// شروع شود.');
      }
    }
    if (req.user.previewPageEditor) {
      validatePreviewSlug(dto.slug);
      validatePreviewUrls(dto.imageUrl);
    }
    const safeDescription = req.user.previewPageEditor && typeof dto.description === 'string'
      ? sanitizePreviewHtml(dto.description)
      : dto.description;
    const cat = await this.prisma.category.update({
      where: { id },
      data: {
        name: dto.name,
        slug: dto.slug.trim().toLowerCase(),
        ...(dto.parentId !== undefined ? { parentId: dto.parentId || null } : {}),
        imageUrl: dto.imageUrl,
        badgeText: dto.badgeText,
        description: safeDescription,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        ...(dto.seoH1 !== undefined ? { seoH1: dto.seoH1 || null } : {}),
        ...(dto.seoFocusKeyword !== undefined ? { seoFocusKeyword: dto.seoFocusKeyword || null } : {}),
        ...(dto.seoCanonical !== undefined ? { seoCanonical: dto.seoCanonical || null } : {}),
        ...(dto.seoNoIndex !== undefined ? { seoNoIndex: dto.seoNoIndex } : {}),
        ...(dto.seoFaqs !== undefined ? { seoFaqs: dto.seoFaqs as object } : {}),
        isFeatured: dto.isFeatured,
        sortOrder: dto.sortOrder,
      },
    });
    await this.logAction(req, 'CATEGORY_UPDATED', 'CATEGORY', id, `بروزرسانی سئو/اطلاعات دسته‌بندی ${cat.name}`);
    return cat;
  }

  @Delete('categories/:id')
  @ApiOperation({ summary: '[Admin] Delete a category' })
  async deleteCategory(@Request() req: AuthReq, @Param('id') id: string) {
    const cat = await this.prisma.category.delete({ where: { id } });
    await this.logAction(req, 'CATEGORY_DELETED', 'CATEGORY', id, `حذف دسته‌بندی ${cat.name}`);
    return cat;
  }

  // ==========================================
  // MAGAZINE BLOG POSTS & ARTICLE SEO CRUD
  // ==========================================
  @Get('posts')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] List all magazine blog posts' })
  listPosts() {
    return this.prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Post('posts')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Create a new SEO magazine article' })
  async createPost(@Request() req: AuthReq, @Body() dto: UpsertBlogPostDto) {
    if (req.user.previewPageEditor) {
      validatePreviewSlug(dto.slug);
      validatePreviewUrls(dto.coverImageUrl);
    }
    const post = await this.prisma.blogPost.create({
      data: {
        title: dto.title,
        slug: dto.slug.trim().toLowerCase(),
        excerpt: dto.excerpt,
        content: req.user.previewPageEditor ? sanitizePreviewHtml(dto.content) : dto.content,
        coverImageUrl: dto.coverImageUrl,
        categoryName: dto.categoryName || 'راهنمای خرید',
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        isPublished: dto.isPublished ?? true,
        publishedAt: dto.isPublished === false ? null : new Date(),
      },
    });
    await this.logAction(req, 'BLOG_POST_CREATED', 'BLOG', post.id, `انتشار مقاله: ${post.title}`);
    return post;
  }

  @Patch('posts/:id')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] Update a magazine article & its SEO fields' })
  async updatePost(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: UpsertBlogPostDto,
  ) {
    if (req.user.previewPageEditor) {
      validatePreviewSlug(dto.slug);
      validatePreviewUrls(dto.coverImageUrl);
    }
    const post = await this.prisma.blogPost.update({
      where: { id },
      data: {
        title: dto.title,
        slug: dto.slug.trim().toLowerCase(),
        excerpt: dto.excerpt,
        content: req.user.previewPageEditor ? sanitizePreviewHtml(dto.content) : dto.content,
        coverImageUrl: dto.coverImageUrl,
        categoryName: dto.categoryName,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        isPublished: dto.isPublished,
        publishedAt: dto.isPublished ? new Date() : null,
      },
    });
    await this.logAction(req, 'BLOG_POST_UPDATED', 'BLOG', id, `بروزرسانی مقاله: ${post.title}`);
    return post;
  }

  @Delete('posts/:id')
  @ApiOperation({ summary: '[Admin] Delete a magazine article' })
  async deletePost(@Request() req: AuthReq, @Param('id') id: string) {
    const post = await this.prisma.blogPost.delete({ where: { id } });
    await this.logAction(req, 'BLOG_POST_DELETED', 'BLOG', id, `حذف مقاله: ${post.title}`);
    return post;
  }

  // ==========================================
  // VIDEO TESTIMONIALS CRUD
  // ==========================================
  @Get('videos')
  @ApiOperation({ summary: '[Admin] List customer video testimonials' })
  listVideos() {
    return this.prisma.videoTestimonial.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  @Post('videos')
  @ApiOperation({ summary: '[Admin] Add a customer video testimonial' })
  async createVideo(@Request() req: AuthReq, @Body() dto: CreateVideoTestimonialDto) {
    const lastVideo = await this.prisma.videoTestimonial.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const vid = await this.prisma.videoTestimonial.create({
      data: {
        title: dto.title,
        customerName: dto.customerName || 'خریدار چارقد',
        city: dto.city || '',
        quote: dto.quote || '',
        duration: dto.duration || '00:30',
        videoUrl: dto.videoUrl,
        posterUrl: dto.posterUrl,
        productTitle: dto.productTitle || '',
        productSlug: dto.productSlug || '',
        rating: dto.rating || 5,
        sortOrder: dto.sortOrder ?? (lastVideo ? lastVideo.sortOrder + 1 : 1),
        isActive: dto.isActive ?? true,
      },
    });
    await this.logAction(req, 'VIDEO_CREATED', 'CMS', vid.id, `افزودن ویدیو رضایت: ${vid.title}`);
    return vid;
  }

  @Patch('videos/:id')
  @ApiOperation({ summary: '[Admin] Update a customer video testimonial' })
  async updateVideo(@Request() req: AuthReq, @Param('id') id: string, @Body() dto: UpdateVideoTestimonialDto) {
    const vid = await this.prisma.videoTestimonial.update({
      where: { id },
      data: dto,
    });
    await this.logAction(req, 'VIDEO_UPDATED', 'CMS', vid.id, `ویرایش ویدیو رضایت: ${vid.title}`);
    return vid;
  }

  @Post('videos/:id/copy')
  @ApiOperation({ summary: '[Admin] Duplicate a customer video testimonial' })
  async copyVideo(@Request() req: AuthReq, @Param('id') id: string) {
    const source = await this.prisma.videoTestimonial.findUnique({ where: { id } });
    if (!source) {
      throw new NotFoundException('ویدیو یافت نشد.');
    }

    const lastVideo = await this.prisma.videoTestimonial.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    const copied = await this.prisma.videoTestimonial.create({
      data: {
        title: `${source.title} - کپی`,
        customerName: source.customerName,
        city: source.city,
        quote: source.quote,
        duration: source.duration,
        videoUrl: source.videoUrl,
        posterUrl: source.posterUrl,
        productTitle: source.productTitle,
        productSlug: source.productSlug,
        rating: source.rating,
        sortOrder: (lastVideo?.sortOrder ?? 0) + 1,
        isActive: false,
      },
    });
    await this.logAction(req, 'VIDEO_COPIED', 'CMS', copied.id, `کپی ویدیو رضایت: ${source.title}`);
    return copied;
  }

  @Delete('videos/:id')
  @ApiOperation({ summary: '[Admin] Delete a customer video testimonial' })
  async deleteVideo(@Request() req: AuthReq, @Param('id') id: string) {
    const vid = await this.prisma.videoTestimonial.delete({ where: { id } });
    await this.logAction(req, 'VIDEO_DELETED', 'CMS', id, `حذف ویدیو: ${vid.title}`);
    return vid;
  }

  // ==========================================
  // PRODUCT ATTRIBUTES & VALUES CRUD (سایز، رنگ، جنس پارچه و...)
  // ==========================================
  @Get('attributes')
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiOperation({ summary: '[Admin] List all product attributes and their values' })
  listAttributes() {
    return this.prisma.attribute.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        values: { orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }] },
      },
    });
  }

  @Post('attributes')
  @ApiOperation({ summary: '[Admin] Create a new product attribute (e.g. جنس پارچه، رنگ، قدبندی)' })
  async createAttribute(@Request() req: AuthReq, @Body() dto: CreateAttributeDto) {
    const attr = await this.prisma.attribute.create({
      data: {
        name: dto.name.trim(),
        slug: dto.slug.trim().toLowerCase(),
        displayType: dto.displayType,
      },
      include: { values: true },
    });
    await this.logAction(req, 'ATTRIBUTE_CREATED', 'ATTRIBUTE', attr.id, `تعریف ویژگی جدید: ${attr.name}`);
    return attr;
  }

  @Delete('attributes/:id')
  @ApiOperation({ summary: '[Admin] Delete a product attribute and all its values' })
  async deleteAttribute(@Request() req: AuthReq, @Param('id') id: string) {
    const attr = await this.prisma.attribute.delete({ where: { id } });
    await this.logAction(req, 'ATTRIBUTE_DELETED', 'ATTRIBUTE', id, `حذف ویژگی: ${attr.name}`);
    return attr;
  }

  @Post('attributes/:id/values')
  @ApiOperation({ summary: '[Admin] Add a new value to an attribute (with optional hex color)' })
  async createAttributeValue(
    @Request() req: AuthReq,
    @Param('id') attributeId: string,
    @Body() dto: CreateAttributeValueDto,
  ) {
    const val = await this.prisma.attributeValue.create({
      data: {
        attributeId,
        label: dto.label.trim(),
        slug: dto.slug.trim().toLowerCase(),
        hexColor: dto.hexColor || null,
      },
    });
    await this.logAction(
      req,
      'ATTRIBUTE_VALUE_CREATED',
      'ATTRIBUTE',
      attributeId,
      `افزودن مقدار «${val.label}» به ویژگی`,
    );
    return val;
  }

  @Delete('attributes/values/:valueId')
  @ApiOperation({ summary: '[Admin] Delete an attribute value' })
  deleteAttributeValue(@Param('valueId') valueId: string) {
    return this.prisma.attributeValue.delete({ where: { id: valueId } });
  }
}
