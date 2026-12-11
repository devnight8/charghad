import { BadRequestException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '@prisma/client';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from '../sms/sms.service';
import { UpdateProfileDto } from './dto/auth.dto';
import { getPreviewAdminPassword, PREVIEW_ADMIN_PHONE } from './preview-admin';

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

  async sendOtp(phone: string) {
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

    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 2 * 60_000); // 2 minutes

    await this.prisma.otpCode.create({
      data: {
        phone,
        codeHash: this.hashCode(code),
        expiresAt,
      },
    });

    const smsResult = await this.smsService.sendOtp(phone, code);
    this.logger.log(`[OTP] Phone: ${phone} | Provider: ${smsResult.provider}`);

    return {
      message: 'کد تایید به شماره موبایل شما ارسال شد.',
      provider: smsResult.provider,
      expiresInSeconds: 120,
      ...(process.env.NODE_ENV !== 'production' ? { devCode: code } : {}),
    };
  }

  async verifyOtp(phone: string, code: string) {
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        usedAt: null,
        expiresAt: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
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

    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    const user = await this.prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone },
    });

    return this.createSession(user);
  }

  async loginPreviewAdmin(password: string) {
    const expected = getPreviewAdminPassword();
    if (!expected) throw new NotFoundException();

    const digest = (value: string) => createHash('sha256').update(value).digest();
    if (!timingSafeEqual(digest(password), digest(expected))) {
      throw new UnauthorizedException('رمز حساب مدیر تستی اشتباه است.');
    }

    const user = await this.prisma.user.findUnique({ where: { phone: PREVIEW_ADMIN_PHONE } });
    if (!user?.isActive || user.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('حساب مدیر تستی در دسترس نیست.');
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
