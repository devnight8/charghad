import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from '@nestjs/common';
import type { CheckoutAmounts } from '@charghad/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CartService } from '../cart/cart.service';
import { OrdersService, type CheckoutCart } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto, ValidateCouponDto } from './dto/order.dto';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly cartService: CartService,
  ) {}

  @Post('validate-coupon')
  @ApiOperation({ summary: 'Validate a discount coupon against current cart subtotal' })
  async validateCoupon(
    @Request() req: { user: { userId: string } },
    @Body() dto: ValidateCouponDto,
  ) {
    const cart = await this.cartService.getCart(req.user.userId);
    const { coupon, discountAmount } = await this.ordersService.validateCoupon(
      dto.code,
      cart.subtotal,
    );
    return {
      code: coupon.code,
      discountAmount,
      finalSubtotal: Math.max(0, cart.subtotal - discountAmount),
    };
  }

  @Post('checkout-quote')
  quoteCheckout(
    @Request() req: { user: { userId: string } },
    @Body() body: CheckoutCart,
  ) {
    return this.ordersService.quoteCheckout(req.user.userId, body);
  }

  @Post('direct-checkout')
  @ApiOperation({ summary: 'Create order directly from storefront cart with optional wallet deduction' })
  directCheckout(
    @Request() req: { user: { userId: string } },
    @Body()
    body: {
      items: Array<{
        productId: string;
        slug?: string;
        title: string;
        variantId?: string;
        variantLabel?: string;
        unitPrice: number;
        quantity: number;
      }>;
      addressSnapshot: Record<string, unknown>;
      shippingMethod?: string;
      couponCode?: string;
      useWallet?: boolean;
      customerNote?: string;
      expectedAmounts?: CheckoutAmounts;
    },
  ) {
    return this.ordersService.directCheckout(req.user.userId, body);
  }

  @Post()
  @ApiOperation({ summary: 'Create order from current cart (atomic stock decrement)' })
  createOrder(@Request() req: { user: { userId: string } }, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(req.user.userId, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'List authenticated user orders' })
  findMyOrders(@Request() req: { user: { userId: string } }) {
    return this.ordersService.findUserOrders(req.user.userId);
  }

  @Get(':orderNumber')
  @ApiOperation({ summary: 'Get order details by order number' })
  findByOrderNumber(
    @Param('orderNumber') orderNumber: string,
    @Request() req: { user: { userId: string; role: UserRole } },
  ) {
    return this.ordersService.findByOrderNumber(orderNumber, req.user);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: '[Admin] Update order status & postal tracking code' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }
}
