import { Body, Controller, NotFoundException, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';
import { assertRateLimit, getClientIp } from '../common/rate-limit';
import { PrismaService } from '../prisma/prisma.service';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class TrackOrderDto {
  @Transform(trim)
  @IsString()
  @Length(4, 40)
  orderNumber!: string;

  @Transform(trim)
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر وارد کنید (مثلاً 09123456789).' })
  phone!: string;
}

@ApiTags('Orders')
@Controller('orders')
export class OrderTrackController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('track')
  @ApiOperation({ summary: 'Track an order status and postal code using order number + customer phone' })
  async track(
    @Body() dto: TrackOrderDto,
    @Req() req: { ip?: string; socket?: { remoteAddress?: string } },
  ) {
    assertRateLimit(`order-track:ip:${getClientIp(req)}`, 10, 10 * 60 * 1000);
    const normalizedOrder = dto.orderNumber.toUpperCase();
    assertRateLimit(`order-track:order:${normalizedOrder}`, 8, 10 * 60 * 1000);

    const order = await this.prisma.order.findFirst({
      where: {
        orderNumber: normalizedOrder,
        user: { phone: dto.phone },
      },
      select: {
        orderNumber: true,
        status: true,
        trackingCode: true,
        shippingMethod: true,
        totalAmount: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { items: true } },
      },
    });

    if (!order) {
      throw new NotFoundException('سفارشی با این شماره سفارش و شماره موبایل یافت نشد.');
    }

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      trackingCode: order.trackingCode,
      shippingMethod: order.shippingMethod,
      totalAmount: order.totalAmount,
      itemCount: order._count.items,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
