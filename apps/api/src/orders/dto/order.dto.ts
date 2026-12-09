import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class ValidateCouponDto {
  @ApiProperty({ example: 'CHARGHAD10' })
  @IsString()
  code!: string;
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
  trackingCode?: string;
}
