import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export async function enqueueSale(tx: Prisma.TransactionClient, orderId: string, paidAt: Date) {
  if (!process.env.HESABA_ENDPOINT) return;
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: {
      id: true, orderNumber: true, status: true, userId: true, totalAmount: true,
      shippingCost: true, discountAmount: true,
      items: { select: { skuSnapshot: true, quantity: true, unitPrice: true } },
      payments: { where: { status: 'VERIFIED' }, select: { status: true, gateway: true, amount: true, refId: true } },
    },
  });
  const { userId, ...sale } = order;
  const debit = await tx.walletTransaction.aggregate({
    where: { userId, type: 'DEBIT', referenceId: order.orderNumber }, _sum: { amount: true },
  });
  const payload = JSON.stringify({ ...sale, walletUsed: -(debit._sum.amount ?? 0), paidAt: paidAt.toISOString() });
  await tx.$executeRaw`INSERT INTO "HesabaSale" ("orderId",payload) VALUES (${orderId},${payload}::jsonb) ON CONFLICT DO NOTHING`;
}

@Injectable()
export class HesabaDelivery implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private running = false;
  private readonly log = new Logger(HesabaDelivery.name);
  constructor(private readonly db: PrismaService) {}

  async onModuleInit() {
    const endpoint = process.env.HESABA_ENDPOINT;
    if (!endpoint) return;
    const url = new URL(endpoint);
    const key = process.env.HESABA_KEY;
    if (!key || key.length < 32 || (url.protocol !== 'https:' && url.origin !== 'http://127.0.0.1:4610')) {
      throw Error('Invalid Hesaba endpoint or key');
    }
    await this.db.$queryRaw`SELECT 1 FROM "HesabaSale" LIMIT 1`;
    this.timer = setInterval(() => void this.deliver(endpoint, key), 5000);
    void this.deliver(endpoint, key);
  }

  onModuleDestroy() { clearInterval(this.timer); }

  async deliver(endpoint: string, key: string) {
    if (this.running) return;
    this.running = true;
    try {
      const rows = await this.db.$queryRaw<{orderId:string; payload:unknown}[]>`
        SELECT "orderId",payload FROM "HesabaSale" WHERE "deliveredAt" IS NULL
        AND "nextTry" <= now() ORDER BY "createdAt","orderId" LIMIT 30`;
      for (const row of rows) {
        try {
          const result = await fetch(endpoint, {
            method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
            body: JSON.stringify(row.payload),
          });
          if (!result.ok || (await result.json() as {accepted?: string}).accepted !== row.orderId) throw Error();
          await this.db.$executeRaw`UPDATE "HesabaSale" SET "deliveredAt"=now() WHERE "orderId"=${row.orderId}`;
        } catch {
          this.log.warn('Hesaba delivery pending: ' + row.orderId);
          await this.db.$executeRaw`UPDATE "HesabaSale" SET "nextTry"=now()+interval '1 minute' WHERE "orderId"=${row.orderId}`;
        }
      }
    } catch { this.log.error('Hesaba queue unavailable'); }
    finally { this.running = false; }
  }
}
