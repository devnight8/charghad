import { HttpException, HttpStatus } from '@nestjs/common';

const MAX_KEYS = 10_000;
const buckets = new Map<string, number[]>();

export function getClientIp(req: { ip?: string; socket?: { remoteAddress?: string } }): string {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message = 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره امتحان کنید.',
): void {
  const now = Date.now();
  const existing = buckets.get(key);
  const recent = existing ? existing.filter((at) => now - at < windowMs) : [];

  if (recent.length >= limit) {
    buckets.set(key, recent);
    throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
  }

  recent.push(now);
  buckets.set(key, recent);

  // Evict stale entries periodically so memory remains strictly bounded.
  if (buckets.size > MAX_KEYS) {
    for (const [bucketKey, timestamps] of buckets) {
      if (timestamps.length === 0 || now - timestamps[timestamps.length - 1] > 15 * 60 * 1000) {
        buckets.delete(bucketKey);
      }
      if (buckets.size <= MAX_KEYS / 2) break;
    }
    if (buckets.size > MAX_KEYS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) buckets.delete(oldestKey);
    }
  }
}
