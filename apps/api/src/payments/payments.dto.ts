import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class SandboxPaymentDto {
  @IsString()
  authority!: string;

  @IsIn(['OK', 'NOK'])
  status!: 'OK' | 'NOK';
}

export class RequestPaymentDto {
  @ApiProperty({ example: 'ord-cuid-123' })
  @IsString()
  orderId!: string;

  @ApiPropertyOptional({ enum: ['zarinpal', 'zibal', 'sandbox', 'card'], default: 'zarinpal' })
  @IsOptional()
  @IsIn(['zarinpal', 'zibal', 'sandbox', 'card'])
  gateway?: 'zarinpal' | 'zibal' | 'sandbox' | 'card';
}
