import { BadRequestException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '@prisma/client';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from '../sms/sms.service';
import { UpdateProfileDto } from './dto/auth.dto';
import { displayAccountPhone, isPreview, previewAccountPhone, PREVIEW_FULL_ADMIN_PHONE, PREVIEW_MANAGER_PHONE } from './preview-admin';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private previewRequestWindow = { until: 0, count: 0 };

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
    if (isPreview()) throw new NotFoundException();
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
    if (isPreview()) throw new NotFoundException();
    await this.consumeOtp(phone, code);
    return this.createSession(await this.findOrCreateUser(phone));
  }

  async sendPreviewOtp(client: string, phone: string) {
    if (!isPreview()) throw new NotFoundException();

    const now = Date.now();
    if (now >= this.previewRequestWindow.until) {
      this.previewRequestWindow = { until: now + 60_000, count: 0 };
    }
    if (this.previewRequestWindow.count >= 60) {
      throw new HttpException('درخواست کد تستی زیاد است. یک دقیقه دیگر تلاش کنید.', HttpStatus.TOO_MANY_REQUESTS);
    }
    this.previewRequestWindow.count += 1;
    return { devCode: await this.issueOtp(previewAccountPhone(client, phone)) };
  }

  async verifyPreviewOtp(client: string | undefined, phone: string, code: string) {
    if (!isPreview()) throw new NotFoundException();
    if (!client) throw new UnauthorizedException('لطفاً دوباره کد تأیید بگیرید.');
    const accountPhone = previewAccountPhone(client, phone);
    await this.consumeOtp(accountPhone, code);
    const user = await this.findOrCreateUser(accountPhone);
    if (!user.isActive || user.role !== UserRole.CUSTOMER) {
      throw new UnauthorizedException('حساب تستی در دسترس نیست.');
    }
    return this.createSession(user, phone === PREVIEW_MANAGER_PHONE);
  }

  async grantPreviewAdminAccess(requester: { phone: string; previewPageEditor?: boolean }, password: string) {
    if (!isPreview()) throw new NotFoundException();
    if (!requester.previewPageEditor || requester.phone !== PREVIEW_MANAGER_PHONE) {
      throw new ForbiddenException('با شمارهٔ مدیر تستی وارد شوید.');
    }

    const expected = process.env.PREVIEW_ADMIN_PASSWORD;
    if (!expected || expected.length < 32) throw new NotFoundException('رمز مدیر تستی در سرویس تنظیم نشده است.');
    const digest = (value: string) => createHash('sha256').update(value).digest();
    if (!timingSafeEqual(digest(password), digest(expected))) {
      throw new UnauthorizedException('رمز مدیر تستی اشتباه است.');
    }

    const user = await this.prisma.user.upsert({
      where: { phone: PREVIEW_FULL_ADMIN_PHONE },
      update: {},
      create: {
        phone: PREVIEW_FULL_ADMIN_PHONE,
        firstName: 'مدیر',
        lastName: 'چارقد',
        role: UserRole.ADMIN,
      },
    });
    if (!user.isActive || user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('حساب مدیر تستی در دسترس نیست.');
    }
    return this.createSession(user);
  }

  private async createSession(user: User, previewPageEditor = false) {
    const phone = displayAccountPhone(user.phone);
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      phone,
      role: user.role,
      ...(previewPageEditor && { previewPageEditor }),
    });

    return {
      accessToken,
      user: {
        id: user.id,
        phone,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        ...(previewPageEditor && { previewPageEditor }),
        walletBalance: user.walletBalance,
        loyaltyPoints: user.loyaltyPoints,
        heightCm: user.heightCm,
        recommendedSize: user.recommendedSize,
        fitPreference: user.fitPreference,
        preferredStyle: user.preferredStyle,
      },
    };
  }

  async getProfile(userId: string, previewPageEditor = false) {
    const user = await this.prisma.user.findUnique({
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
    return user && { ...user, phone: displayAccountPhone(user.phone), ...(previewPageEditor && { previewPageEditor }) };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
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
    return { ...user, phone: displayAccountPhone(user.phone) };
  }
}
