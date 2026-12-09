import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty()
  @IsString()
  productId!: string;

  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({ example: 'کیفیت پارچه فوق‌العاده' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: 'خیلی خوش‌دوخت و سبک هست، حتماً پیشنهاد می‌کنم.' })
  @IsString()
  body!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;
}

export class VoteReviewDto {
  @ApiProperty({ description: 'true for بله (helpful), false for خیر' })
  @IsBoolean()
  helpful!: boolean;
}

export class ModerateReviewDto {
  @ApiProperty({ enum: ReviewStatus })
  @IsEnum(ReviewStatus)
  status!: ReviewStatus;

  @ApiPropertyOptional({ example: 'ممنون از اعتماد و نظر ارزشمند شما همراه گرامی چارقد.' })
  @IsOptional()
  @IsString()
  storeReply?: string;

  @ApiPropertyOptional({ example: 'محتوا خارج از موضوع محصول است.' })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class UpdateReviewDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty()
  @IsString()
  body!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  storeReply?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class BulkModerateReviewsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  ids!: string[];

  @ApiProperty({ enum: ReviewStatus })
  @IsEnum(ReviewStatus)
  status!: ReviewStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  storeReply?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
