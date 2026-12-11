import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class SendOtpDto {
  @ApiProperty({ example: '09162913501', description: 'شماره موبایل ایران (11 رقم)' })
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست (مثال: 09123456789)' })
  phone!: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '09162913501' })
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست' })
  phone!: string;

  @ApiProperty({ example: '123456', description: 'کد تایید ۶ رقمی' })
  @IsString()
  @Length(6, 6, { message: 'کد تایید باید ۶ رقم باشد' })
  code!: string;
}

export class SendPreviewOtpDto {
  @IsString()
  @Length(1, 128)
  password!: string;

  @IsOptional()
  @IsString()
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست' })
  phone?: string;
}

export class VerifyPreviewOtpDto extends SendPreviewOtpDto {
  @IsString()
  @Matches(/^\d{6}$/, { message: 'کد تایید باید ۶ رقم باشد' })
  code!: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'زهرا' })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({ example: 'محمدی' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ example: 'user@example.com' })
  @IsOptional()
  @IsEmail({}, { message: 'ایمیل معتبر نیست' })
  email?: string;
}
