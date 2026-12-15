import { Body, Controller, Get, Header, Headers, Patch, Post, Req, Request, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { randomBytes } from 'crypto';
import type { Response } from 'express';
import { assertRateLimit, getClientIp } from '../common/rate-limit';
import { AuthService } from './auth.service';
import { SendOtpDto, UpdateProfileDto, VerifyOtpDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PREVIEW_BROWSER_COOKIE, PREVIEW_BROWSER_TTL_SECONDS, readPreviewClient } from './preview-admin';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('otp/send')
  @ApiOperation({ summary: 'Send 6-digit SMS OTP code to Iranian mobile number' })
  sendOtp(@Body() dto: SendOtpDto, @Req() req: { ip?: string; socket?: { remoteAddress?: string } }) {
    assertRateLimit(`otp-send:ip:${getClientIp(req)}`, 20, 10 * 60 * 1000);
    assertRateLimit(`otp-send:phone:${dto.phone}`, 5, 10 * 60 * 1000);
    return this.authService.sendOtp(dto.phone);
  }

  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP code and receive JWT access token' })
  verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: { ip?: string; socket?: { remoteAddress?: string } }) {
    assertRateLimit(`otp-verify:ip:${getClientIp(req)}`, 30, 10 * 60 * 1000);
    assertRateLimit(`otp-verify:phone:${dto.phone}`, 8, 10 * 60 * 1000);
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
