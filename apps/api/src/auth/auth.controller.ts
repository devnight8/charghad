import { Body, Controller, Get, Header, Headers, HttpException, HttpStatus, Patch, Post, Req, Request, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { randomBytes } from 'crypto';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { SendOtpDto, UpdateProfileDto, VerifyOtpDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PREVIEW_BROWSER_COOKIE, PREVIEW_BROWSER_TTL_SECONDS, readPreviewClient } from './preview-admin';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly attempts = new Map<string, number[]>();

  constructor(private readonly authService: AuthService) {}

  private clientIp(req: { ip?: string; headers: Record<string, unknown> }) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
    return req.ip || 'unknown';
  }

  private assertRate(key: string, limit: number, windowMs: number) {
    const now = Date.now();
    const recent = (this.attempts.get(key) || []).filter((at) => now - at < windowMs);
    if (recent.length >= limit) {
      throw new HttpException('تعداد تلاش بیش از حد مجاز است. کمی بعد دوباره امتحان کنید.', HttpStatus.TOO_MANY_REQUESTS);
    }
    recent.push(now);
    this.attempts.set(key, recent);
  }

  @Post('otp/send')
  @ApiOperation({ summary: 'Send 6-digit SMS OTP code to Iranian mobile number' })
  sendOtp(@Body() dto: SendOtpDto, @Req() req: { ip?: string; headers: Record<string, unknown> }) {
    this.assertRate(`otp-send:ip:${this.clientIp(req)}`, 20, 10 * 60 * 1000);
    this.assertRate(`otp-send:phone:${dto.phone}`, 5, 10 * 60 * 1000);
    return this.authService.sendOtp(dto.phone);
  }

  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP code and receive JWT access token' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: { ip?: string; headers: Record<string, unknown> }) {
    this.assertRate(`otp-verify:ip:${this.clientIp(req)}`, 30, 10 * 60 * 1000);
    this.assertRate(`otp-verify:phone:${dto.phone}`, 8, 10 * 60 * 1000);
    return this.authService.verifyOtp(dto.phone, dto.code);
  }

  @Post('preview-otp/send')
  @Header('Cache-Control', 'no-store')
  async sendPreviewOtp(
    @Body() dto: SendOtpDto,
    @Headers('cookie') cookies: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const client = readPreviewClient(cookies) ?? randomBytes(32).toString('hex');
    const response = await this.authService.sendPreviewOtp(client, dto.phone);
    res.cookie(PREVIEW_BROWSER_COOKIE, client, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth/preview-otp',
      maxAge: PREVIEW_BROWSER_TTL_SECONDS * 1000,
    });
    return response;
  }

  @Post('preview-otp/verify')
  @Header('Cache-Control', 'no-store')
  verifyPreviewOtp(@Body() dto: VerifyOtpDto, @Headers('cookie') cookies?: string) {
    return this.authService.verifyPreviewOtp(readPreviewClient(cookies), dto.phone, dto.code);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile and addresses' })
  getProfile(@Request() req: { user: { userId: string; previewPageEditor?: boolean } }) {
    return this.authService.getProfile(req.user.userId, req.user.previewPageEditor);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update authenticated user profile' })
  updateProfile(
    @Request() req: { user: { userId: string } },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user.userId, dto);
  }
}
