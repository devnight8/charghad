import { BadRequestException } from '@nestjs/common';

export function cardSettings(value: unknown) {
  const data = value as Record<string, unknown> | null;
  const enabled = data?.enabled === true;
  const number = String(data?.number ?? '').replace(/[ -]/g, '');
  const holder = String(data?.holder ?? '').trim();
  const bank = String(data?.bank ?? '').trim();
  if ((number || enabled) && !/^\d{16}$/.test(number) || enabled && (!holder || !bank) ||
      holder.length > 100 || bank.length > 60) {
    throw new BadRequestException('شماره ۱۶ رقمی کارت، نام بانک و صاحب کارت را بررسی کنید.');
  }
  return { enabled, number, holder, bank };
}
