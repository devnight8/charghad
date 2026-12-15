import { Body, Controller, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { assertRateLimit, getClientIp } from '../common/rate-limit';
import { OrdersService } from './orders.service';
import { PreviewCouponDto } from './dto/order.dto';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('validate')
  @ApiOperation({ summary: 'Validate a coupon for a storefront cart subtotal' })
  async validate(@Body() dto: PreviewCouponDto, @Req() req: { ip?: string; socket?: { remoteAddress?: string } }) {
    assertRateLimit(`coupon-validate:ip:${getClientIp(req)}`, 15, 10 * 60 * 1000);
    const { coupon, discountAmount } = await this.ordersService.validateCoupon(
      dto.code,
      dto.subtotal,
    );
    return {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      maxDiscount: coupon.maxDiscount,
      minOrderAmount: coupon.minOrderAmount,
      subtotal: dto.subtotal,
      discountAmount,
    };
  }
}
