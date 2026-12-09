import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReturnRequestType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateSizeProfileDto {
  @ApiProperty({ example: 165 })
  @IsInt()
  @Min(130)
  @Max(200)
  heightCm!: number;

  @ApiProperty({ example: 'STANDARD' })
  @IsString()
  fitPreference!: string; // STANDARD | LOOSE | TALL_HEELS

  @ApiProperty({ example: 'CHADOR' })
  @IsString()
  preferredStyle!: string; // CHADOR | ABAYA | BOTH
}

export class CreateReturnRequestDto {
  @IsString()
  orderId!: string;

  @IsEnum(ReturnRequestType)
  type!: ReturnRequestType;

  @IsString()
  reason!: string;

  @IsOptional()
  @IsString()
  requestedSize?: string;
}

export class CreateStockAlertDto {
  @IsString()
  productId!: string;

  @IsOptional()
  @IsString()
  variantId?: string;

  @IsOptional()
  @IsString()
  variantLabel?: string;
}

export class CreateTicketDto {
  @IsOptional()
  @IsString()
  orderId?: string;

  @IsString()
  subject!: string;

  @IsString()
  category!: string;

  @IsString()
  body!: string;
}

export class ReplyTicketDto {
  @IsString()
  body!: string;
}

export class RedeemLoyaltyDto {
  @IsInt()
  @Min(100)
  points!: number;
}
