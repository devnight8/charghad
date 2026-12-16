import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from './sms.service';

export type AdminAlertEvent = 'newOrder' | 'cardReceipt' | 'newTicket' | 'lowStock' | 'test';

export interface AdminAlertConfig {
  enabled: boolean;
  notifyOnNewOrder: boolean;
  notifyOnCardReceipt: boolean;
  notifyOnNewTicket: boolean;
  notifyOnLowStock: boolean;
  smsPhones: string;
  telegramBotToken: string;
  telegramChatId: string;
  baleBotToken: string;
  baleChatId: string;
}

const DEFAULT_CONFIG: AdminAlertConfig = {
  enabled: false,
  notifyOnNewOrder: true,
  notifyOnCardReceipt: true,
  notifyOnNewTicket: true,
  notifyOnLowStock: true,
  smsPhones: '',
  telegramBotToken: '',
  telegramChatId: '',
  baleBotToken: '',
  baleChatId: '',
};

@Injectable()
export class AdminAlertService {
  private readonly logger = new Logger(AdminAlertService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly smsService: SmsService,
  ) {}

  async getConfig(): Promise<AdminAlertConfig> {
    const row = await this.prisma.siteSetting.findUnique({ where: { key: 'adminAlerts' } });
    if (!row?.value || typeof row.value !== 'object') return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...(row.value as Partial<AdminAlertConfig>) };
  }

  async notify(event: AdminAlertEvent, message: string): Promise<{ sent: string[]; errors: string[] }> {
    const sent: string[] = [];
    const errors: string[] = [];
    try {
      const cfg = await this.getConfig();
      if (event !== 'test') {
        if (!cfg.enabled) return { sent, errors };
        if (event === 'newOrder' && !cfg.notifyOnNewOrder) return { sent, errors };
        if (event === 'cardReceipt' && !cfg.notifyOnCardReceipt) return { sent, errors };
        if (event === 'newTicket' && !cfg.notifyOnNewTicket) return { sent, errors };
        if (event === 'lowStock' && !cfg.notifyOnLowStock) return { sent, errors };
      }

      const BOT_TOKEN_PATTERN = /^\d+:[A-Za-z0-9_-]{20,}$/;
      const tasks: Promise<void>[] = [];

      // 1. Telegram Bot API
      const tgToken = cfg.telegramBotToken?.trim() || '';
      if (tgToken && cfg.telegramChatId?.trim()) {
        if (!BOT_TOKEN_PATTERN.test(tgToken)) {
          errors.push('telegram: invalid token format');
        } else {
          tasks.push(
            fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: cfg.telegramChatId.trim(),
                text: message,
              }),
              signal: AbortSignal.timeout(7000),
            })
              .then((res) => {
                if (res.ok) sent.push('telegram');
                else errors.push(`telegram: HTTP ${res.status}`);
              })
              .catch(() => {
                errors.push('telegram: request failed');
              }),
          );
        }
      }

      // 2. Bale Messenger Bot API (Iranian Telegram-compatible Bot API)
      const baleToken = cfg.baleBotToken?.trim() || '';
      if (baleToken && cfg.baleChatId?.trim()) {
        if (!BOT_TOKEN_PATTERN.test(baleToken)) {
          errors.push('bale: invalid token format');
        } else {
          tasks.push(
            fetch(`https://tapi.bale.ai/bot${baleToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: cfg.baleChatId.trim(),
                text: message,
              }),
              signal: AbortSignal.timeout(7000),
            })
              .then((res) => {
                if (res.ok) sent.push('bale');
                else errors.push(`bale: HTTP ${res.status}`);
              })
              .catch(() => {
                errors.push('bale: request failed');
              }),
          );
        }
      }

      // 3. Admin SMS numbers
      const phones = (cfg.smsPhones || '')
        .split(/[,،\s]+/)
        .map((p) => p.trim())
        .filter((p) => /^09\d{9}$/.test(p));
      for (const phone of phones.slice(0, 5)) {
        tasks.push(
          this.smsService
            .sendNotification(phone, message.slice(0, 260))
            .then((ok) => {
              if (ok) sent.push(`sms:${phone}`);
              else errors.push(`sms:${phone}`);
            })
            .catch(() => {
              errors.push(`sms:${phone}`);
            }),
        );
      }

      await Promise.all(tasks);
      if (errors.length > 0) {
        this.logger.warn(`AdminAlert (${event}) partial errors: ${errors.join(', ')}`);
      }
    } catch (err) {
      this.logger.error(`AdminAlert (${event}) failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    return { sent, errors };
  }
}
