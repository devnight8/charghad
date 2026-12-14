import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SmsProviderType = 'console' | 'kavenegar' | 'smsir' | 'melipayamak';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly provider: SmsProviderType;
  private readonly apiKey: string;
  private readonly otpTemplate: string;
  private readonly senderNumber: string;

  constructor(private readonly config: ConfigService) {
    this.provider = (
      this.config.get<string>('SMS_PROVIDER') || 'console'
    ).toLowerCase() as SmsProviderType;
    this.apiKey = this.config.get<string>('SMS_API_KEY') || '';
    this.otpTemplate = this.config.get<string>('SMS_TEMPLATE_OTP') || 'charghad-otp';
    this.senderNumber = this.config.get<string>('SMS_SENDER') || '';
  }

  /**
   * Send 6-digit OTP via Kavenegar / SMS.ir / Melipayamak (or console in dev mode).
   */
  async sendOtp(phone: string, code: string): Promise<{ provider: string; sent: boolean }> {
    if (!this.apiKey || this.provider === 'console') {
      this.logger.log(`[SMS-DEV] OTP to ${phone}: ${code}`);
      return { provider: 'console', sent: true };
    }

    try {
      if (this.provider === 'kavenegar') {
        const url = `https://api.kavenegar.com/v1/${encodeURIComponent(
          this.apiKey,
        )}/verify/lookup.json?receptor=${encodeURIComponent(phone)}&token=${encodeURIComponent(
          code,
        )}&template=${encodeURIComponent(this.otpTemplate)}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Kavenegar HTTP ${res.status}`);
        return { provider: 'kavenegar', sent: true };
      }

      if (this.provider === 'smsir') {
        const templateId = Number(this.otpTemplate) || 100000;
        const res = await fetch('https://api.sms.ir/v1/send/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
          },
          body: JSON.stringify({
            mobile: phone,
            templateId,
            parameters: [{ name: 'CODE', value: code }],
          }),
        });
        if (!res.ok) throw new Error(`SMS.ir HTTP ${res.status}`);
        return { provider: 'smsir', sent: true };
      }

      if (this.provider === 'melipayamak') {
        const res = await fetch(
          `https://console.melipayamak.com/api/send/otp/${encodeURIComponent(this.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to: phone }),
          },
        );
        if (!res.ok) throw new Error(`Melipayamak HTTP ${res.status}`);
        return { provider: 'melipayamak', sent: true };
      }
    } catch (err) {
      this.logger.error(`SMS provider (${this.provider}) failed, falling back to log:`, err);
      this.logger.log(`[SMS-FALLBACK] OTP to ${phone}: ${code}`);
      return { provider: `${this.provider}:fallback`, sent: false };
    }

    return { provider: 'console', sent: true };
  }

  /**
   * Transactional SMS notification (order paid, tracking code, back-in-stock).
   */
  async sendNotification(phone: string, message: string): Promise<boolean> {
    if (!this.apiKey || this.provider === 'console') {
      this.logger.log(`[SMS-DEV] Notify ${phone}: ${message}`);
      return false;
    }

    try {
      if (this.provider === 'kavenegar') {
        const params = new URLSearchParams({
          receptor: phone,
          message,
          ...(this.senderNumber ? { sender: this.senderNumber } : {}),
        });
        const response = await fetch(
          `https://api.kavenegar.com/v1/${encodeURIComponent(this.apiKey)}/sms/send.json?${params.toString()}`,
        );
        return response.ok;
      } else {
        this.logger.log(`[SMS-${this.provider}] Notify ${phone}: ${message}`);
      }
    } catch (err) {
      this.logger.error(`Transactional SMS failed for ${phone}:`, err);
    }
    return false;
  }
}
