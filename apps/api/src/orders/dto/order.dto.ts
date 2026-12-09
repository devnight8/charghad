import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ValidateCouponDto {
  @ApiProperty({ example: 'CHARGHAD10' })
  @IsString()
  code!: string;
}

export class PreviewCouponDto {
  @ApiProperty({ example: 'CHARGHAD10' })
  @IsString()
  @MaxLength(80)
  code!: string;

  @ApiProperty({ example: 9800000 })
  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  subtotal!: number;
}

export class CreateOrderDto {
  @ApiProperty()
  @IsString()
  addressId!: string;

  @ApiPropertyOptional({ example: 'CHARGHAD10' })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiPropertyOptional({ example: 'post_pishtaz' })
  @IsOptional()
  @IsString()
  shippingMethod?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerNote?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @ApiPropertyOptional({ example: '19847561029384756' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  trackingCode?: string;
}
