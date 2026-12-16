import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Request,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequestPaymentDto, SandboxPaymentDto } from './payments.dto';
import { UserRole } from '@prisma/client';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('options')
  async options() {
    return { sandbox: this.paymentsService.localSimulatorEnabled, card: (await this.paymentsService.cardOptions()).enabled };
  }

  @Get('card/mine')
  @UseGuards(JwtAuthGuard)
  mine(@Request() req: {user:{userId:string}}) {
    return this.paymentsService.cardList(req.user.userId);
  }

  @Post('card/:id/receipt')
  @UseGuards(JwtAuthGuard)
  receipt(@Param('id') id:string, @Body('reference') reference:string, @Request() req:{user:{userId:string}}) {
    return this.paymentsService.submitCard(id,req.user.userId,reference);
  }

  @Post('card/:id/receipt-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }))
  receiptImage(
    @Param('id') id: string,
    @UploadedFile() file: { originalname: string; buffer: Buffer } | undefined,
    @Request() req: { user: { userId: string } },
  ) {
    return this.paymentsService.uploadCardReceiptImage(id, req.user.userId, file);
  }

  @Get('card/:id/receipt-image')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async getReceiptImage(
    @Param('id') id: string,
    @Request() req: { user: { userId: string; role: UserRole } },
  ) {
    const img = await this.paymentsService.getCardReceiptImage(id, req.user);
    return new StreamableFile(Buffer.from(img.data), { type: img.mimeType, length: img.size });
  }

  @Get('card/review')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles(UserRole.ADMIN)
  review(@Query('all') all?: string) {
    return this.paymentsService.cardList(undefined, all === 'true');
  }

  @Post('card/:id/review')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles(UserRole.ADMIN)
  decide(@Param('id') id:string, @Body('reference') reference:string, @Body('approve') approve:boolean,
    @Request() req:{user:{userId:string}}) {
    return this.paymentsService.reviewCard(id,reference,approve,req.user.userId);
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
