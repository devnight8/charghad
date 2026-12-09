import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

export class CreateAddressDto {
  @ApiPropertyOptional({ example: 'منزل' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: 'زهرا محمدی' })
  @IsString()
  recipientName!: string;

  @ApiProperty({ example: '09162913501' })
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل گیرنده معتبر نیست' })
  recipientPhone!: string;

  @ApiProperty({ example: 'خوزستان' })
  @IsString()
  province!: string;

  @ApiProperty({ example: 'اهواز' })
  @IsString()
  city!: string;

  @ApiProperty({ example: '6133512345' })
  @IsString()
  @Matches(/^\d{10}$/, { message: 'کد پستی باید ۱۰ رقم باشد' })
  postalCode!: string;

  @ApiProperty({ example: 'کیانپارس، خیابان...' })
  @IsString()
  fullAddress!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
