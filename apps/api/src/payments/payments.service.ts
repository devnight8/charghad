import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { enqueueSale } from './hesaba';
import { SmsService } from '../sms/sms.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly smsService: SmsService,
  ) {}

  private get apiPublicUrl() {
    return this.config.get<string>('API_PUBLIC_URL') || 'http://localhost:4000/api/v1';
  }

  get frontendUrl() {
    return this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
  }

  get localSimulatorEnabled() {
    const mode = this.config.get<string>('NODE_ENV') || (process.env.npm_lifecycle_event === 'start:dev' ? 'development' : '');
    return ['development', 'test'].includes(mode)
      && this.config.get<string>('PAYMENT_SANDBOX') !== 'false';
  }

  /**
   * Request a payment session from Zarinpal v4, Zibal v1, or local Sandbox.
   */
  async requestPayment(userId: string, orderId: string, gateway: 'zarinpal' | 'zibal' | 'sandbox' = 'zarinpal') {
    try {
      return await this.initiate(userId, orderId, gateway);
    } catch (error) {
      await this.releaseWallet(orderId, userId);
      throw error;
    }
  }

  private async releaseWallet(orderId: string, userId: string) {
    await this.prisma.$transaction(async tx => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId, status: OrderStatus.PENDING_PAYMENT, payments: { none: { status: PaymentStatus.PENDING } } },
      });
      if (!order) return;
      const debit = await tx.walletTransaction.findFirst({
        where: { userId, referenceId: order.orderNumber, type: 'DEBIT' },
      });
      if (!debit) return;
      const amount = -debit.amount;
      const claimed = await tx.order.updateMany({
        where: { id: orderId, status: OrderStatus.PENDING_PAYMENT, totalAmount: order.totalAmount, discountAmount: { gte: amount } },
        data: { totalAmount: { increment: amount }, discountAmount: { decrement: amount } },
      });
      if (!claimed.count) return;
      await tx.walletTransaction.update({ where: { id: debit.id }, data: { referenceId: 'released:' + order.orderNumber } });
      await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: amount } } });
      await tx.walletTransaction.create({ data: {
        userId, amount, referenceId: order.orderNumber, type: 'REFUND',
        description: 'بازگشت اعتبار سفارش ' + order.orderNumber,
      } });
    });
  }

  private async initiate(
    userId: string,
    orderId: string,
    requestedGateway: 'zarinpal' | 'zibal' | 'sandbox' = 'zarinpal',
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { user: { select: { phone: true, email: true } } },
    });
    if (!order) {
      throw new NotFoundException('سفارش مورد نظر یافت نشد.');
    }
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new BadRequestException('این سفارش در انتظار پرداخت نیست.');
    }

    const amountRials = order.totalAmount * 10; // Convert Toman -> Rials for Iranian PSPs
    const callbackUrl = `${this.apiPublicUrl}/payments/callback`;
    const description = `پرداخت سفارش ${order.orderNumber} - حجاب‌سرای چارقد`;

    const zarinpalMerchant = this.config.get<string>('ZARINPAL_MERCHANT_ID') || '';
    const zibalMerchant = this.config.get<string>('ZIBAL_MERCHANT_ID') || '';
    const isSandbox = this.config.get<string>('NODE_ENV') !== 'production'
      && (this.config.get<string>('PAYMENT_SANDBOX') === 'true' || this.localSimulatorEnabled);

    // 1. Zarinpal v4
    if (requestedGateway === 'zarinpal' && zarinpalMerchant) {
      const base = isSandbox
        ? 'https://sandbox.zarinpal.com/pg/v4/payment'
        : 'https://payment.zarinpal.com/pg/v4/payment';
      const startPayBase = isSandbox
        ? 'https://sandbox.zarinpal.com/pg/StartPay'
        : 'https://payment.zarinpal.com/pg/StartPay';

      const res = await fetch(`${base}/request.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_id: zarinpalMerchant,
          amount: amountRials,
          callback_url: `${callbackUrl}?gateway=zarinpal`,
          description,
          metadata: { mobile: order.user.phone, email: order.user.email || undefined },
        }),
      });
      const json = (await res.json()) as {
        data?: { code?: number; authority?: string };
        errors?: unknown;
      };
      if (json.data?.code === 100 && json.data.authority) {
        const payment = await this.prisma.payment.create({
          data: {
            orderId: order.id,
            gateway: 'zarinpal',
            authority: json.data.authority,
            amount: order.totalAmount,
            status: PaymentStatus.PENDING,
          },
        });
        return {
          paymentId: payment.id,
          gateway: 'zarinpal',
          authority: json.data.authority,
          paymentUrl: `${startPayBase}/${json.data.authority}`,
        };
      }
      this.logger.error('Zarinpal request error:', json.errors);
      throw new BadRequestException('خطا در اتصال به درگاه زرین‌پال.');
    }

    // 2. Zibal v1
    if (requestedGateway === 'zibal' && (zibalMerchant || isSandbox)) {
      const merchant = zibalMerchant || 'zibal';
      const res = await fetch('https://gateway.zibal.ir/v1/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant,
          amount: amountRials,
          callbackUrl: `${callbackUrl}?gateway=zibal`,
          description,
          orderId: order.orderNumber,
          mobile: order.user.phone,
        }),
      });
      const json = (await res.json()) as { result?: number; trackId?: number };
      if (json.result === 100 && json.trackId) {
        const authority = String(json.trackId);
        const payment = await this.prisma.payment.create({
          data: {
            orderId: order.id,
            gateway: 'zibal',
            authority,
            amount: order.totalAmount,
            status: PaymentStatus.PENDING,
          },
        });
        return {
          paymentId: payment.id,
          gateway: 'zibal',
          authority,
          paymentUrl: `https://gateway.zibal.ir/start/${authority}`,
        };
      }
      throw new BadRequestException('خطا در اتصال به درگاه زیبال.');
    }

    if (requestedGateway !== 'sandbox' || !this.localSimulatorEnabled) {
      throw new BadRequestException('درگاه پرداخت انتخاب‌شده در دسترس نیست.');
    }
    const authority = `SBX-${randomUUID()}`;
    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        gateway: 'sandbox',
        authority,
        amount: order.totalAmount,
        status: PaymentStatus.PENDING,
      },
    });
    return {
      paymentId: payment.id,
      gateway: 'sandbox',
      authority,
      amount: payment.amount,
      orderNumber: order.orderNumber,
    };
  }

  /**
   * Verify callback from Zarinpal / Zibal / Sandbox and update Order + Loyalty Points atomically.
   */
  async verifyCallback(query: {
    gateway?: string;
    Authority?: string;
    Status?: string;
    trackId?: string;
    success?: string;
  }, simulatorUserId?: string) {
    const authority = query.Authority || query.trackId || '';
    if (!authority) {
      return { ok: false, reason: 'کد تراکنش یافت نشد.' };
    }

    const payment = await this.prisma.payment.findUnique({
      where: { authority },
      include: { order: { include: { user: { select: { id: true, phone: true } } } } },
    });
    if (!payment) {
      return { ok: false, reason: 'رکورد پرداخت در سیستم یافت نشد.' };
    }

    const gateway = payment.gateway;
    if ((query.gateway && query.gateway !== gateway) ||
        (gateway === 'sandbox' && (!this.localSimulatorEnabled || simulatorUserId !== payment.order.user.id))) {
      return { ok: false, reason: 'درگاه پرداخت با تراکنش ثبت‌شده مطابقت ندارد.' };
    }

    if (payment.status === PaymentStatus.FAILED) {
      return { ok: false, orderNumber: payment.order.orderNumber, reason: 'این تراکنش ناموفق بوده است.' };
    }
    if (payment.status === PaymentStatus.VERIFIED) {
      return {
        ok: true,
        orderNumber: payment.order.orderNumber,
        refId: payment.refId || authority,
        amount: payment.amount,
      };
    }

    const isSandbox = this.config.get<string>('NODE_ENV') !== 'production'
      && (this.config.get<string>('PAYMENT_SANDBOX') === 'true' || this.localSimulatorEnabled);
    let verified = false;
    let refId = '';

    if (gateway === 'sandbox') {
      verified = query.Status === 'OK';
      refId = `REF-${Date.now().toString().slice(-8)}`;
    } else if (gateway === 'zarinpal') {
      if (query.Status === 'OK') {
        const merchant = this.config.get<string>('ZARINPAL_MERCHANT_ID') || '';
        const base = isSandbox
          ? 'https://sandbox.zarinpal.com/pg/v4/payment'
          : 'https://payment.zarinpal.com/pg/v4/payment';
        const res = await fetch(`${base}/verify.json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            merchant_id: merchant,
            amount: payment.amount * 10,
            authority,
          }),
        });
        const json = (await res.json()) as { data?: { code?: number; ref_id?: number; amount?: number } };
        const amountOk = json.data?.amount == null || json.data.amount === payment.amount * 10;
        if ((json.data?.code === 100 || json.data?.code === 101) && amountOk) {
          verified = true;
          refId = String(json.data.ref_id || authority);
        }
      }
    } else if (gateway === 'zibal') {
      if (query.success === '1') {
        const merchant = this.config.get<string>('ZIBAL_MERCHANT_ID') || 'zibal';
        const res = await fetch('https://gateway.zibal.ir/v1/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ merchant, trackId: Number(authority) }),
        });
        const json = (await res.json()) as { result?: number; refNumber?: number; amount?: number };
        const amountOk = json.amount == null || json.amount === payment.amount * 10;
        if ((json.result === 100 || json.result === 201) && amountOk) {
          verified = true;
          refId = String(json.refNumber || authority);
        }
      }
    }

    if (!verified) {
      await this.prisma.payment.updateMany({
        where: { id: payment.id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
      await this.releaseWallet(payment.orderId, payment.order.user.id);
      return { ok: false, orderNumber: payment.order.orderNumber, reason: 'پرداخت لغو یا ناموفق بود.' };
    }

    const earnedPoints = Math.max(5, Math.floor(payment.amount / 100_000));
    const paidAt = new Date();
    const applied = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.VERIFIED, refId, paidAt },
      });
      if (updated.count === 0) return false;
      const updatedOrder = await tx.order.updateMany({
        where: { id: payment.orderId, status: OrderStatus.PENDING_PAYMENT, totalAmount: payment.amount },
        data: { status: OrderStatus.PAID },
      });
      if (!updatedOrder.count) throw new BadRequestException('وضعیت یا مبلغ سفارش تغییر کرده است.');
      if (gateway === 'sandbox') return true;
      if ((gateway === 'zarinpal' && !isSandbox) ||
          (gateway === 'zibal' && (this.config.get<string>('ZIBAL_MERCHANT_ID') || 'zibal') !== 'zibal')) {
        await enqueueSale(tx, payment.orderId, paidAt);
      }
      await tx.user.update({
        where: { id: payment.order.user.id },
        data: { loyaltyPoints: { increment: earnedPoints } },
      });
      const member = await tx.storeMember.findUnique({where:{userId:payment.order.user.id}});
      if (member?.invitedBy && !member.rewardedAt) {
        const first = await tx.storeMember.updateMany({where:{userId:member.userId,rewardedAt:null},data:{rewardedAt:new Date()}});
        if (first.count) {
          await tx.user.update({where:{id:member.invitedBy},data:{walletBalance:{increment:20000}}});
          await tx.walletTransaction.create({data:{userId:member.invitedBy,amount:20000,type:'CREDIT',referenceId:payment.orderId,description:'پاداش معرفی دوست'}});
        }
      }
      if (payment.order.couponCode) {
        await tx.coupon.updateMany({
          where: { code: payment.order.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }
      return true;
    });
    if (!applied) {
      const current = await this.prisma.payment.findUnique({ where: { authority } });
      if (current?.status !== PaymentStatus.VERIFIED) {
        return { ok: false, reason: 'پرداخت آزمایشی ناموفق بود.' };
      }
      refId = current.refId || authority;
    }
    if (!applied || gateway === 'sandbox') {
      return {
        ok: true,
        orderNumber: payment.order.orderNumber,
        refId: payment.refId || refId || authority,
        amount: payment.amount,
      };
    }

    await this.smsService.sendNotification(
      payment.order.user.phone,
      `حجاب‌سرای چارقد: سفارش ${payment.order.orderNumber} با موفقیت پرداخت شد. کد پیگیری: ${refId}`,
    );

    return {
      ok: true,
      orderNumber: payment.order.orderNumber,
      refId,
      amount: payment.amount,
      earnedPoints,
    };
  }
}
