import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestPaymentDto, SandboxPaymentDto } from './payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('options')
  options() {
    return { sandbox: this.paymentsService.localSimulatorEnabled };
  }

  @Post('sandbox')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  sandbox(@Request() req: { user: { userId: string } }, @Body() dto: SandboxPaymentDto) {
    return this.paymentsService.verifyCallback({
      gateway: 'sandbox', Authority: dto.authority, Status: dto.status,
    }, req.user.userId);
  }

  @Post('request')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate payment via Zarinpal, Zibal, or local Sandbox' })
  requestPayment(
    @Request() req: { user: { userId: string } },
    @Body() dto: RequestPaymentDto,
  ) {
    return this.paymentsService.requestPayment(
      req.user.userId,
      dto.orderId,
      dto.gateway || 'zarinpal',
    );
  }

  @Get('callback')
  @ApiOperation({ summary: 'PSP callback URL (verifies payment and redirects to storefront receipt)' })
  async callback(
    @Query()
    query: {
      gateway?: string;
      Authority?: string;
      Status?: string;
      trackId?: string;
      success?: string;
    },
    @Res() res: Response,
  ) {
    const result = await this.paymentsService.verifyCallback(query);
    const params = new URLSearchParams({
      status: result.ok ? 'success' : 'failed',
      ...(result.orderNumber ? { orderNumber: result.orderNumber } : {}),
      ...(result.refId ? { refId: result.refId } : {}),
      ...(result.amount ? { amount: String(result.amount) } : {}),
      ...(result.reason ? { reason: result.reason } : {}),
    });
    return res.redirect(`${this.paymentsService.frontendUrl}/checkout/result?${params.toString()}`);
  }
}
