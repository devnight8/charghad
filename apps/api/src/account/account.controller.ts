import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TicketStatus, WalletTxType } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { assertRateLimit } from '../common/rate-limit';
import { PrismaService } from '../prisma/prisma.service';
import { AdminAlertService } from '../sms/admin-alert.service';
import {
  CreateReturnRequestDto,
  CreateStockAlertDto,
  CreateTicketDto,
  RedeemLoyaltyDto,
  ReplyTicketDto,
  UpdateSizeProfileDto,
} from './dto/account.dto';

interface AuthReq {
  user: { userId: string; phone: string };
}

function computeRecommendedSize(heightCm: number, fitPreference: string): string {
  let effective = heightCm;
  if (fitPreference === 'TALL_HEELS') effective += 5;
  if (fitPreference === 'LOOSE') effective += 3;
  if (effective <= 152) return '150';
  if (effective <= 158) return '155';
  if (effective <= 164) return '160';
  if (effective <= 169) return '165';
  return '170';
}

@ApiTags('Account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('account')
export class AccountController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminAlerts: AdminAlertService,
  ) {}

  // ==========================================
  // SMART SIZE PROFILE
  // ==========================================
  @Patch('size-profile')
  @ApiOperation({ summary: 'Save customer height & fit preference to get automatic size recommendations' })
  async updateSizeProfile(@Request() req: AuthReq, @Body() dto: UpdateSizeProfileDto) {
    const recommendedSize = computeRecommendedSize(dto.heightCm, dto.fitPreference);
    return this.prisma.user.update({
      where: { id: req.user.userId },
      data: {
        heightCm: dto.heightCm,
        fitPreference: dto.fitPreference,
        preferredStyle: dto.preferredStyle,
        recommendedSize,
      },
      select: {
        id: true,
        heightCm: true,
        fitPreference: true,
        preferredStyle: true,
        recommendedSize: true,
      },
    });
  }

  // ==========================================
  // WALLET & LOYALTY CLUB
  // ==========================================
  @Get('wallet')
  @ApiOperation({ summary: 'Get customer wallet balance, loyalty points & transaction history' })
  async getWallet(@Request() req: AuthReq) {
    const [user, transactions] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { walletBalance: true, loyaltyPoints: true },
      }),
      this.prisma.walletTransaction.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
    return {
      walletBalance: user?.walletBalance ?? 0,
      loyaltyPoints: user?.loyaltyPoints ?? 0,
      transactions,
    };
  }

  @Post('loyalty/redeem')
  @ApiOperation({ summary: 'Convert loyalty points into wallet credit (100 pts = 100,000 Toman)' })
  async redeemLoyalty(@Request() req: AuthReq, @Body() dto: RedeemLoyaltyDto) {
    const creditAmount = dto.points * 1000; // 100 points = 100,000 Toman
    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.user.updateMany({
        where: { id: req.user.userId, loyaltyPoints: { gte: dto.points } },
        data: {
          loyaltyPoints: { decrement: dto.points },
          walletBalance: { increment: creditAmount },
        },
      });
      if (claimed.count === 0) {
        throw new BadRequestException('امتیاز باشگاه مشتریان شما برای این تبدیل کافی نیست.');
      }
      await tx.walletTransaction.create({
        data: {
          userId: req.user.userId,
          amount: creditAmount,
          type: WalletTxType.LOYALTY_REDEEM,
          description: `تبدیل ${dto.points} امتیاز باشگاه مشتریان به اعتبار کیف پول`,
        },
      });
      return tx.user.findUniqueOrThrow({
        where: { id: req.user.userId },
        select: { walletBalance: true, loyaltyPoints: true },
      });
    });
  }

  // ==========================================
  // RETURN & SIZE EXCHANGE REQUESTS (RMA)
  // ==========================================
  @Get('returns')
  @ApiOperation({ summary: 'List customer return & size-exchange requests' })
  listReturns(@Request() req: AuthReq) {
    return this.prisma.returnRequest.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { id: true, orderNumber: true, totalAmount: true, createdAt: true } },
      },
    });
  }

  @Post('returns')
  @ApiOperation({ summary: 'Submit a new size-exchange or return request for an order' })
  async createReturn(@Request() req: AuthReq, @Body() dto: CreateReturnRequestDto) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, userId: req.user.userId },
    });
    if (!order) {
      throw new NotFoundException('سفارش مورد نظر در حساب شما یافت نشد.');
    }
    return this.prisma.returnRequest.create({
      data: {
        orderId: dto.orderId,
        userId: req.user.userId,
        type: dto.type,
        reason: dto.reason,
        requestedSize: dto.requestedSize,
      },
      include: {
        order: { select: { id: true, orderNumber: true, totalAmount: true } },
      },
    });
  }

  // ==========================================
  // BACK-IN-STOCK ALERTS
  // ==========================================
  @Get('stock-alerts')
  @ApiOperation({ summary: 'List customer back-in-stock size alerts' })
  listStockAlerts(@Request() req: AuthReq) {
    return this.prisma.stockAlert.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
            basePrice: true,
            images: { take: 1, orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          },
        },
      },
    });
  }

  @Post('stock-alerts')
  @ApiOperation({ summary: 'Subscribe to back-in-stock SMS notification for a product/size' })
  async createStockAlert(@Request() req: AuthReq, @Body() dto: CreateStockAlertDto) {
    const label = dto.variantLabel || 'همه سایزها';
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { phone: true },
    });
    return this.prisma.stockAlert.upsert({
      where: {
        userId_productId_variantLabel: {
          userId: req.user.userId,
          productId: dto.productId,
          variantLabel: label,
        },
      },
      update: { variantId: dto.variantId ?? null },
      create: {
        userId: req.user.userId,
        productId: dto.productId,
        variantId: dto.variantId ?? null,
        variantLabel: label,
        phone: user?.phone || req.user.phone || '',
      },
    });
  }

  @Delete('stock-alerts/:id')
  @ApiOperation({ summary: 'Remove a back-in-stock alert' })
  deleteStockAlert(@Request() req: AuthReq, @Param('id') id: string) {
    return this.prisma.stockAlert.deleteMany({
      where: { id, userId: req.user.userId },
    });
  }

  // ==========================================
  // SUPPORT TICKETS & MY REVIEWS
  // ==========================================
  @Get('tickets')
  @ApiOperation({ summary: 'List customer support tickets with message threads' })
  listTickets(@Request() req: AuthReq) {
    return this.prisma.supportTicket.findMany({
      where: { userId: req.user.userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        order: { select: { id: true, orderNumber: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Open a new support ticket' })
  async createTicket(@Request() req: AuthReq, @Body() dto: CreateTicketDto) {
    assertRateLimit(`ticket-create:user:${req.user.userId}`, 10, 60 * 60 * 1000);
    if (dto.orderId) {
      const ownedOrder = await this.prisma.order.findFirst({
        where: { id: dto.orderId, userId: req.user.userId },
        select: { id: true },
      });
      if (!ownedOrder) {
        throw new NotFoundException('سفارش مورد نظر در حساب شما یافت نشد.');
      }
    }
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { firstName: true, lastName: true, phone: true },
    });
    const senderName =
      [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.phone || 'مشتری';

    const created = await this.prisma.supportTicket.create({
      data: {
        userId: req.user.userId,
        orderId: dto.orderId || null,
        subject: dto.subject,
        category: dto.category,
        status: TicketStatus.OPEN,
        messages: {
          create: {
            senderRole: 'CUSTOMER',
            senderName,
            body: dto.body,
          },
        },
      },
      include: { messages: true, order: { select: { id: true, orderNumber: true } } },
    });
    void this.adminAlerts.notify(
      'newTicket',
      `🎫 تیکت پشتیبانی جدید ثبت شد\nمشتری: ${senderName}\nموضوع: ${dto.subject}`,
    );
    return created;
  }

  @Post('tickets/:id/reply')
  @ApiOperation({ summary: 'Customer reply to an existing ticket' })
  async replyTicket(
    @Request() req: AuthReq,
    @Param('id') id: string,
    @Body() dto: ReplyTicketDto,
  ) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id, userId: req.user.userId },
    });
    if (!ticket) throw new NotFoundException('تیکت یافت نشد.');

    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { firstName: true, lastName: true, phone: true },
    });
    const senderName =
      [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.phone || 'مشتری';

    return this.prisma.$transaction(async (tx) => {
      const msg = await tx.supportTicketMessage.create({
        data: {
          ticketId: id,
          senderRole: 'CUSTOMER',
          senderName,
          body: dto.body,
        },
      });
      await tx.supportTicket.update({
        where: { id },
        data: { status: TicketStatus.OPEN },
      });
      return msg;
    });
  }

  @Get('reviews')
  @ApiOperation({ summary: 'List all reviews submitted by the customer' })
  listMyReviews(@Request() req: AuthReq) {
    return this.prisma.review.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, title: true, slug: true } },
      },
    });
  }
}
