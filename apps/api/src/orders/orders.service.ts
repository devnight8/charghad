import { checkoutAmounts, methodIds, shippingFee, shippingSettings, type CheckoutAmounts } from '@charghad/shared';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CouponType, OrderStatus, ProductStatus, UserRole, WalletTxType } from '@prisma/client';
import { enqueueSale } from '../payments/hesaba';
import { PrismaService } from '../prisma/prisma.service';
import { AdminAlertService } from '../sms/admin-alert.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

export type CheckoutCart = {
  items: Array<{
    productId: string;
    slug?: string;
    variantId?: string;
    variantLabel?: string;
    quantity: number;
  }>;
  couponCode?: string;
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminAlerts: AdminAlertService,
  ) {}

  private async loadShipping() {
    const rows = await this.prisma.siteSetting.findMany({ where: { key: { in: ['shipping', 'general'] } } });
    return shippingSettings(rows.find(row => row.key === 'shipping')?.value,
      rows.find(row => row.key === 'general')?.value);
  }

  private async quoteShipping(requested: string | undefined, net: number) {
    const settings = await this.loadShipping();
    const shippingMethod = methodIds.find(id => settings[id].enabled && (requested === undefined || requested === id));
    if (!shippingMethod) throw new BadRequestException('روش ارسال فعال نیست. صفحه را تازه کنید.');
    return { shippingMethod, shippingCost: shippingFee(settings[shippingMethod], net) };
  }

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

  private async priceCheckout(payload: CheckoutCart) {
    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      throw new BadRequestException('سبد خرید شما خالی است.');
    }
    if (payload.items.length > 50) {
      throw new BadRequestException('حداکثر ۵۰ قلم کالا در هر سفارش مجاز است.');
    }
    if (payload.couponCode !== undefined && (typeof payload.couponCode !== 'string' || payload.couponCode.length > 64)) {
      throw new BadRequestException('کد تخفیف معتبر نیست.');
    }

    const requestedUnits = new Map<string, number>();
    const resolvedItems = await Promise.all(payload.items.map(async (item) => {
      if (!item || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999 ||
        typeof item.productId !== 'string' || (item.slug !== undefined && typeof item.slug !== 'string') ||
        (item.variantId !== undefined && typeof item.variantId !== 'string')) {
        throw new BadRequestException('اطلاعات یکی از کالاهای سبد معتبر نیست.');
      }

      const product = await this.prisma.product.findFirst({
        where: {
          status: ProductStatus.PUBLISHED,
          OR: [{ id: item.productId }, ...(item.slug ? [{ slug: item.slug }] : [])],
        },
        include: {
          variants: {
            where: { isActive: true },
            include: { attributes: { include: { attributeValue: { include: { attribute: true } } } } },
          },
        },
      });
      if (!product) throw new BadRequestException('یکی از کالاهای سبد دیگر برای خرید در دسترس نیست.');

      const variantLabel = (variant: typeof product.variants[number]) => variant.attributes
        .map(({ attributeValue }) => `${attributeValue.attribute.name}: ${attributeValue.label}`).join(' | ');
      const matchingVariants = item.variantLabel
        ? product.variants.filter((variant) => variantLabel(variant) === item.variantLabel)
        : [];
      const variant = product.variants.find((candidate) => candidate.id === item.variantId)
        ?? (matchingVariants.length === 1 ? matchingVariants[0] : undefined);
      if ((product.variants.length || item.variantId) && !variant) {
        throw new BadRequestException(`لطفاً گزینهٔ «${product.title}» را دوباره از صفحهٔ محصول انتخاب کنید.`);
      }
      const stockKey = variant?.id ?? product.id;
      const quantity = (requestedUnits.get(stockKey) ?? 0) + item.quantity;
      if (quantity > (variant?.stock ?? product.totalStock)) {
        throw new BadRequestException(`موجودی «${product.title}» کافی نیست.`);
      }
      requestedUnits.set(stockKey, quantity);
      const unitPrice = variant?.price ?? product.basePrice;
      return {
        productId: product.id,
        variantId: variant?.id,
        titleSnapshot: product.title,
        variantLabelSnapshot: variant ? variantLabel(variant) || null : null,
        skuSnapshot: variant?.sku || product.sku,
        unitPrice,
        quantity: item.quantity,
        totalPrice: unitPrice * item.quantity,
      };
    }));
    const subtotal = resolvedItems.reduce((sum, item) => sum + item.totalPrice, 0);

    let discountAmount = 0;
    let appliedCouponId: string | null = null;
    let appliedCouponCode: string | null = null;
    if (payload.couponCode) {
      const validated = await this.validateCoupon(payload.couponCode, subtotal);
      discountAmount = validated.discountAmount;
      appliedCouponId = validated.coupon.id;
      appliedCouponCode = validated.coupon.code;
    }

    return { resolvedItems, subtotal, discountAmount, appliedCouponId, appliedCouponCode };
  }

  async quoteCheckout(userId: string, payload: CheckoutCart) {
    const [{ subtotal, discountAmount }, shipping, user] = await Promise.all([
      this.priceCheckout(payload),
      this.loadShipping(),
      this.prisma.user.findUnique({ where: { id: userId }, select: { walletBalance: true } }),
    ]);
    return { subtotal, discountAmount, shipping, walletBalance: user?.walletBalance ?? 0 };
  }

  async directCheckout(userId: string, payload: CheckoutCart & {
    addressSnapshot: Record<string, unknown>;
    shippingMethod?: string;
    useWallet?: boolean;
    customerNote?: string;
    expectedAmounts?: CheckoutAmounts;
  }) {
    if (!payload.addressSnapshot || typeof payload.addressSnapshot !== 'object' || Array.isArray(payload.addressSnapshot)) {
      throw new BadRequestException('اطلاعات آدرس ارسال معتبر نیست.');
    }
    if (JSON.stringify(payload.addressSnapshot).length > 4000) {
      throw new BadRequestException('حجم اطلاعات آدرس ارسال بیش از حد مجاز است.');
    }
    if (payload.customerNote !== undefined && (typeof payload.customerNote !== 'string' || payload.customerNote.length > 1000)) {
      throw new BadRequestException('یادداشت سفارش نباید بیش از ۱۰۰۰ کاراکتر باشد.');
    }
    const [{ resolvedItems, subtotal, discountAmount, appliedCouponId, appliedCouponCode }, shipping] =
      await Promise.all([this.priceCheckout(payload), this.loadShipping()]);
    const shippingMethod = methodIds.find(id => shipping[id].enabled &&
      (payload.shippingMethod === undefined || payload.shippingMethod === id));
    if (!shippingMethod) throw new ConflictException('روش ارسال تغییر کرده است. گزینه‌های جدید را بررسی کنید.');
    const orderNumber = `CHG-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase();

    return this.prisma.$transaction(async (tx) => {
      const wallet = payload.useWallet
        ? await tx.user.findUnique({
          where: { id: userId },
          select: { walletBalance: true },
        })
        : null;
      const amounts = checkoutAmounts(subtotal, discountAmount, shipping[shippingMethod], wallet?.walletBalance ?? 0);
      if (payload.expectedAmounts !== undefined && Object.entries(amounts).some(
        ([key, amount]) => payload.expectedAmounts?.[key as keyof CheckoutAmounts] !== amount,
      )) {
        throw new ConflictException('مبلغ سفارش تغییر کرده است. مبلغ جدید را بررسی و دوباره تأیید کنید.');
      }
      const { walletUsed, payableAmount, shippingCost } = amounts;
      if (walletUsed > 0) {
        const debit = await tx.user.updateMany({
          where: { id: userId, walletBalance: { gte: walletUsed } },
          data: { walletBalance: { decrement: walletUsed } },
        });
        if (!debit.count) throw new ConflictException('موجودی کیف پول تغییر کرده است.');
        await tx.walletTransaction.create({
          data: {
            userId,
            amount: -walletUsed,
            referenceId: orderNumber,
            type: WalletTxType.DEBIT,
            description: `استفاده از کیف پول بابت سفارش ${orderNumber}`,
          },
        });
      }

      // Atomic stock check & decrement
      for (const item of resolvedItems) {
        if (item.variantId) {
          const updated = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) {
            throw new ConflictException(`موجودی «${item.titleSnapshot}» کافی نیست.`);
          }
          await tx.product.update({
            where: { id: item.productId },
            data: {
              totalStock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
        } else {
          const updatedProduct = await tx.product.updateMany({
            where: { id: item.productId, totalStock: { gte: item.quantity } },
            data: {
              totalStock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
          if (updatedProduct.count === 0) {
            throw new ConflictException(`موجودی «${item.titleSnapshot}» کافی نیست.`);
          }
        }
      }

      if (appliedCouponId && payableAmount === 0) {
        const bumped = await tx.$executeRaw`
          UPDATE "Coupon"
          SET "usedCount" = "usedCount" + 1
          WHERE id = ${appliedCouponId}
            AND "isActive" = true
            AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")
        `;
        if (bumped === 0) {
          throw new ConflictException('ظرفیت استفاده از این کد تخفیف تکمیل شده است.');
        }
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: payableAmount === 0 ? OrderStatus.PAID : OrderStatus.PENDING_PAYMENT,
          subtotal,
          discountAmount: discountAmount + walletUsed,
          shippingCost,
          totalAmount: payableAmount,
          couponCode: appliedCouponCode,
          shippingMethod,
          customerNote: payload.customerNote,
          addressSnapshot: payload.addressSnapshot as object,
          items: { create: resolvedItems },
        },
        include: { items: true },
      });

      if (payableAmount === 0 && walletUsed > 0) await enqueueSale(tx, order.id, order.createdAt);
      return { order, walletUsed, payableAmount };
    }).then((result) => {
      if (result.payableAmount === 0) {
        void this.adminAlerts.notify(
          'newOrder',
          `🛍️ سفارش جدید (تسویه با کیف پول)\nشماره سفارش: ${result.order.orderNumber}\nمبلغ: ${result.walletUsed.toLocaleString('fa-IR')} تومان`,
        );
      }
      return result;
    });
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

    const { shippingMethod, shippingCost } = await this.quoteShipping(dto.shippingMethod, subtotal - discountAmount);
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
    const orderNumber = `CHG-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase();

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
          await tx.product.update({
            where: { id: item.productId },
            data: {
              totalStock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
        } else {
          const updatedProduct = await tx.product.updateMany({
            where: { id: item.productId, totalStock: { gte: item.quantity } },
            data: {
              totalStock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
          if (updatedProduct.count === 0) {
            throw new BadRequestException(`موجودی محصول «${item.product.title}» کافی نیست.`);
          }
        }
      }

      if (appliedCouponId && totalAmount === 0) {
        const bumped = await tx.$executeRaw`
          UPDATE "Coupon"
          SET "usedCount" = "usedCount" + 1
          WHERE id = ${appliedCouponId}
            AND "isActive" = true
            AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")
        `;
        if (bumped === 0) {
          throw new ConflictException('ظرفیت استفاده از این کد تخفیف تکمیل شده است.');
        }
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: totalAmount === 0 ? OrderStatus.PAID : OrderStatus.PENDING_PAYMENT,
          subtotal,
          discountAmount,
          shippingCost,
          totalAmount,
          couponCode: appliedCouponCode,
          shippingMethod,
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
    const currentOrder = await this.prisma.order.findUnique({
      where: { id },
      select: { trackingCode: true, payments:{select:{gateway:true,status:true}} },
    });
    if (!currentOrder) {
      throw new NotFoundException('سفارش یافت نشد.');
    }

    if (dto.status && ['PAID','PROCESSING','SHIPPED','DELIVERED'].includes(dto.status)
      && currentOrder.payments.some(payment=>payment.gateway==='card'&&payment.status==='PENDING')
      && !currentOrder.payments.some(payment=>payment.status==='VERIFIED')) {
      throw new BadRequestException('ابتدا رسید کارت به کارت را در بخش مالی تأیید کنید.');
    }
    const trackingCode = dto.trackingCode?.trim() || currentOrder.trackingCode;
    if (dto.status === OrderStatus.SHIPPED && !trackingCode) {
      throw new BadRequestException('برای ثبت ارسال، کد رهگیری پستی را وارد کنید.');
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.trackingCode !== undefined ? { trackingCode: dto.trackingCode.trim() || null } : {}),
      },
    });
  }
}
