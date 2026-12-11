import { Body, Controller, Get, Header, Headers, Patch, Post, Request, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { ActivatePreviewBrowserDto, SendOtpDto, UpdateProfileDto, VerifyOtpDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PREVIEW_BROWSER_COOKIE, PREVIEW_BROWSER_TTL_SECONDS } from './preview-admin';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('otp/send')
  @ApiOperation({ summary: 'Send 6-digit SMS OTP code to Iranian mobile number' })
  sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.phone);
  }

  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify OTP code and receive JWT access token' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.phone, dto.code);
  }

  @Post('preview-otp/activate')
  @Header('Cache-Control', 'no-store')
  async activatePreviewBrowser(@Body() dto: ActivatePreviewBrowserDto, @Res({ passthrough: true }) res: Response) {
    const grant = await this.authService.activatePreviewBrowser(dto.password);
    res.cookie(PREVIEW_BROWSER_COOKIE, grant, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/v1/auth/preview-otp',
      maxAge: PREVIEW_BROWSER_TTL_SECONDS * 1000,
    });
    return { activated: true };
  }

  @Post('preview-otp/send')
  @Header('Cache-Control', 'no-store')
  sendPreviewOtp(@Body() dto: SendOtpDto, @Headers('cookie') cookies?: string) {
    return this.authService.sendPreviewOtp(cookies, dto.phone);
  }

  @Post('preview-otp/verify')
  @Header('Cache-Control', 'no-store')
  verifyPreviewOtp(@Body() dto: VerifyOtpDto, @Headers('cookie') cookies?: string) {
    return this.authService.verifyPreviewOtp(cookies, dto.phone, dto.code);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile and addresses' })
  getProfile(@Request() req: { user: { userId: string } }) {
    return this.authService.getProfile(req.user.userId);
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
