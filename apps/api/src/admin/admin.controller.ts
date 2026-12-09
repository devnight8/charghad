import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderStatus, ProductStatus, ReviewStatus, UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCouponDto } from './dto/admin.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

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
      revenueAgg,
    ] = await Promise.all([
      this.prisma.product.count({ where: { status: ProductStatus.PUBLISHED } }),
      this.prisma.product.count({ where: { status: ProductStatus.PUBLISHED, totalStock: { lte: 3 } } }),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
      this.prisma.order.count(),
      this.prisma.order.count({
        where: { status: { in: [OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.PROCESSING] } },
      }),
      this.prisma.review.count({ where: { status: ReviewStatus.PENDING } }),
      this.prisma.order.aggregate({
        where: { status: { not: OrderStatus.CANCELLED } },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      totalRevenue: revenueAgg._sum.totalAmount ?? 0,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      pendingReviews,
    };
  }

  @Get('orders')
  @ApiOperation({ summary: '[Admin] List all store orders with customer & items' })
  listOrders() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, phone: true, firstName: true, lastName: true } },
        items: true,
        payments: true,
      },
    });
  }

  @Get('customers')
  @ApiOperation({ summary: '[Admin] List registered customers with order counts' })
  listCustomers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
    });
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
  createCoupon(@Body() dto: CreateCouponDto) {
    return this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        type: dto.type,
        value: dto.value,
        minOrderAmount: dto.minOrderAmount,
        maxDiscount: dto.maxDiscount,
        usageLimit: dto.usageLimit,
        isActive: true,
      },
    });
  }

  @Delete('coupons/:id')
  @ApiOperation({ summary: '[Admin] Delete a discount coupon' })
  deleteCoupon(@Param('id') id: string) {
    return this.prisma.coupon.delete({ where: { id } });
  }
}
