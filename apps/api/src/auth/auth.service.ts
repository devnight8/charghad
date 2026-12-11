import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '@prisma/client';
import { createHash, createHmac, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from '../sms/sms.service';
import { UpdateProfileDto } from './dto/auth.dto';
import { getPreviewAdminPassword, PREVIEW_ADMIN_PHONE, PREVIEW_BROWSER_COOKIE, PREVIEW_BROWSER_TTL_SECONDS, PREVIEW_MANAGER_PHONE } from './preview-admin';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly smsService: SmsService,
  ) {}

  private hashCode(code: string): string {
    return createHash('sha256').update(code).digest('hex');
  }

  private async issueOtp(phone: string) {
    // Simple cooldown check (60 seconds)
    const recentOtp = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 60_000) },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentOtp) {
      throw new BadRequestException('کد تایید به تازگی ارسال شده است. لطفاً ۶۰ ثانیه صبر کنید.');
    }

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 2 * 60_000); // 2 minutes

    await this.prisma.otpCode.create({
      data: {
        phone,
        codeHash: this.hashCode(code),
        expiresAt,
      },
    });
    return code;
  }

  async sendOtp(phone: string) {
    if (process.env.PREVIEW_ADMIN_ENABLED === 'true') throw new NotFoundException();
    const code = await this.issueOtp(phone);
    const smsResult = await this.smsService.sendOtp(phone, code);
    this.logger.log(`[OTP] Phone: ${phone} | Provider: ${smsResult.provider}`);

    return {
      message: 'کد تایید به شماره موبایل شما ارسال شد.',
      provider: smsResult.provider,
      expiresInSeconds: 120,
      ...(process.env.NODE_ENV !== 'production' ? { devCode: code } : {}),
    };
  }

  private async consumeOtp(phone: string, code: string) {
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        expiresAt: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord || otpRecord.usedAt) {
      throw new UnauthorizedException('کد تایید نامعتبر یا منقضی شده است.');
    }

    if (otpRecord.attempts >= 5) {
      throw new UnauthorizedException('تعداد تلاش‌های ناموفق بیش از حد مجاز است. مجدداً درخواست کد دهید.');
    }

    if (otpRecord.codeHash !== this.hashCode(code)) {
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('کد تایید وارد شده اشتباه است.');
    }

    const now = new Date();
    const consumed = await this.prisma.otpCode.updateMany({
      where: { id: otpRecord.id, usedAt: null, expiresAt: { gte: now }, attempts: { lt: 5 } },
      data: { usedAt: now },
    });
    if (!consumed.count) throw new UnauthorizedException('کد تایید نامعتبر یا منقضی شده است.');
  }

  private findOrCreateUser(phone: string) {
    return this.prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone },
    });
  }

  async verifyOtp(phone: string, code: string) {
    if (process.env.PREVIEW_ADMIN_ENABLED === 'true') throw new NotFoundException();
    await this.consumeOtp(phone, code);
    return this.createSession(await this.findOrCreateUser(phone));
  }

  async activatePreviewBrowser(password: string) {
    const expected = getPreviewAdminPassword();
    if (!expected) throw new NotFoundException();

    const digest = (value: string) => createHash('sha256').update(value).digest();
    if (!timingSafeEqual(digest(password), digest(expected))) {
      throw new UnauthorizedException('رمز دسترسی نسخهٔ تستی اشتباه است.');
    }
    return this.jwtService.signAsync({}, {
      secret: this.previewBrowserSigningKey(expected),
      audience: PREVIEW_BROWSER_COOKIE,
      expiresIn: PREVIEW_BROWSER_TTL_SECONDS,
    });
  }

  private previewBrowserSigningKey(password: string) {
    return createHmac('sha256', password).update(PREVIEW_BROWSER_COOKIE).digest('hex');
  }

  private async requirePreviewBrowser(cookies?: string) {
    const password = getPreviewAdminPassword();
    if (!password) throw new NotFoundException();

    const prefix = `${PREVIEW_BROWSER_COOKIE}=`;
    const grant = cookies?.split(';').map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix));
    if (grant) {
      try {
        await this.jwtService.verifyAsync(grant.slice(prefix.length), {
          secret: this.previewBrowserSigningKey(password),
          audience: PREVIEW_BROWSER_COOKIE,
          algorithms: ['HS256'],
        });
        return;
      } catch {
        // Ask the tester to activate this browser again after the grant expires.
      }
    }
    throw new ForbiddenException('برای دریافت کد، ابتدا این مرورگر را برای نسخهٔ تستی فعال کنید.');
  }

  private async getPreviewAdmin() {
    const user = await this.prisma.user.findUnique({ where: { phone: PREVIEW_ADMIN_PHONE } });
    if (!user?.isActive || user.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('حساب مدیر تستی در دسترس نیست.');
    }
    return user;
  }

  async sendPreviewOtp(cookies: string | undefined, phone: string) {
    await this.requirePreviewBrowser(cookies);
    const manager = phone === PREVIEW_MANAGER_PHONE;
    if (manager) {
      await this.getPreviewAdmin();
    } else {
      const user = await this.prisma.user.findUnique({ where: { phone } });
      if (user && (!user.isActive || user.role !== UserRole.CUSTOMER)) {
        throw new UnauthorizedException('این شماره برای ورود به حساب مشتری تستی در دسترس نیست.');
      }
    }

    return { devCode: await this.issueOtp(manager ? PREVIEW_ADMIN_PHONE : phone) };
  }

  async verifyPreviewOtp(cookies: string | undefined, phone: string, code: string) {
    await this.requirePreviewBrowser(cookies);
    const manager = phone === PREVIEW_MANAGER_PHONE;
    await this.consumeOtp(manager ? PREVIEW_ADMIN_PHONE : phone, code);

    if (manager) return this.createSession(await this.getPreviewAdmin());

    const user = await this.findOrCreateUser(phone);
    if (!user.isActive || user.role !== UserRole.CUSTOMER) {
      throw new UnauthorizedException('این شماره برای ورود به حساب مشتری تستی در دسترس نیست.');
    }
    return this.createSession(user);
  }

  private async createSession(user: User) {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      phone: user.phone,
      role: user.role,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        walletBalance: user.walletBalance,
        loyaltyPoints: user.loyaltyPoints,
        heightCm: user.heightCm,
        recommendedSize: user.recommendedSize,
        fitPreference: user.fitPreference,
        preferredStyle: user.preferredStyle,
      },
    };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        walletBalance: true,
        loyaltyPoints: true,
        heightCm: true,
        recommendedSize: true,
        fitPreference: true,
        preferredStyle: true,
        addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] },
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true,
        phone: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
      },
    });
  }
}
