import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CouponType, OrderStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async validateCoupon(code: string, subtotal: number) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    const now = new Date();
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('کد تخفیف معتبر نیست.');
    }
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new BadRequestException('زمان استفاده از این کد تخفیف هنوز فرا نرسیده است.');
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw new BadRequestException('مهلت استفاده از این کد تخفیف به پایان رسیده است.');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('ظرفیت استفاده از این کد تخفیف تکمیل شده است.');
    }
    if (coupon.minOrderAmount !== null && subtotal < coupon.minOrderAmount) {
      throw new BadRequestException(
        `حداقل مبلغ خرید برای این کد تخفیف ${coupon.minOrderAmount.toLocaleString('fa-IR')} تومان است.`,
      );
    }

    let discountAmount =
      coupon.type === CouponType.PERCENT
        ? Math.floor((subtotal * coupon.value) / 100)
        : coupon.value;

    if (coupon.maxDiscount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
    discountAmount = Math.min(discountAmount, subtotal);

    return { coupon, discountAmount };
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, userId },
    });
    if (!address) {
      throw new NotFoundException('آدرس انتخاب‌شده یافت نشد.');
    }

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
            variant: {
              include: {
                attributes: {
                  include: { attributeValue: { include: { attribute: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('سبد خرید شما خالی است.');
    }

    const subtotal = cart.items.reduce((sum, item) => {
      const unitPrice = item.variant?.price ?? item.product.basePrice;
      return sum + unitPrice * item.quantity;
    }, 0);

    let discountAmount = 0;
    let appliedCouponId: string | null = null;
    let appliedCouponCode: string | null = null;

    if (dto.couponCode) {
      const validated = await this.validateCoupon(dto.couponCode, subtotal);
      discountAmount = validated.discountAmount;
      appliedCouponId = validated.coupon.id;
      appliedCouponCode = validated.coupon.code;
    }

    // Free shipping threshold: 2,000,000 Toman (configurable later)
    const shippingCost = subtotal - discountAmount >= 2_000_000 ? 0 : 65_000;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
    const orderNumber = `CHG-${Date.now().toString().slice(-8)}`;

    return this.prisma.$transaction(async (tx) => {
      // Atomic stock check & decrement
      for (const item of cart.items) {
        if (item.variantId) {
          const updated = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) {
            throw new BadRequestException(`موجودی محصول «${item.product.title}» کافی نیست.`);
          }
        }
        await tx.product.update({
          where: { id: item.productId },
          data: {
            totalStock: { decrement: item.quantity },
            soldCount: { increment: item.quantity },
          },
        });
      }

      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: OrderStatus.PENDING_PAYMENT,
          subtotal,
          discountAmount,
          shippingCost,
          totalAmount,
          couponCode: appliedCouponCode,
          shippingMethod: dto.shippingMethod || 'post_pishtaz',
          customerNote: dto.customerNote,
          addressSnapshot: {
            recipientName: address.recipientName,
            recipientPhone: address.recipientPhone,
            province: address.province,
            city: address.city,
            postalCode: address.postalCode,
            fullAddress: address.fullAddress,
          },
          items: {
            create: cart.items.map((item) => {
              const unitPrice = item.variant?.price ?? item.product.basePrice;
              const variantLabel = item.variant?.attributes
                .map((a) => `${a.attributeValue.attribute.name}: ${a.attributeValue.label}`)
                .join(' | ');
              return {
                productId: item.productId,
                variantId: item.variantId,
                titleSnapshot: item.product.title,
                variantLabelSnapshot: variantLabel || null,
                skuSnapshot: item.variant?.sku ?? item.product.sku,
                unitPrice,
                quantity: item.quantity,
                totalPrice: unitPrice * item.quantity,
              };
            }),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    });
  }

  async findUserOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, payments: true },
    });
  }

  async findByOrderNumber(orderNumber: string, requester: { userId: string; role: UserRole }) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payments: true },
    });
    if (!order) {
      throw new NotFoundException('سفارش یافت نشد.');
    }
    if (order.userId !== requester.userId && requester.role !== UserRole.ADMIN) {
      throw new ForbiddenException('دسترسی به این سفارش مجاز نیست.');
    }
    return order;
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    return this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.trackingCode ? { trackingCode: dto.trackingCode } : {}),
      },
    });
  }
}
