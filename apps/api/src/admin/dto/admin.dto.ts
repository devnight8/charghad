import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AttributeDisplayType,
  BannerPlacement,
  CouponType,
  ReturnRequestStatus,
  TicketStatus,
  UserRole,
} from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCouponDto {
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiProperty({ example: 'EID20' })
  @IsString()
  code!: string;

  @ApiProperty({ enum: CouponType, default: CouponType.PERCENT })
  @IsEnum(CouponType)
  type!: CouponType;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  value!: number;

  @ApiPropertyOptional({ example: 1000000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minOrderAmount?: number;

  @ApiPropertyOptional({ example: 1500000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxDiscount?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  usageLimit?: number;
}

export class BulkVariantItemDto {
  @IsString()
  id!: string;

  @IsInt()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  compareAtPrice?: number | null;

  @IsInt()
  @Min(0)
  stock!: number;
}

export class BulkUpdateVariantsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkVariantItemDto)
  items!: BulkVariantItemDto[];
}

export class UpdateReturnRequestDto {
  @IsEnum(ReturnRequestStatus)
  status!: ReturnRequestStatus;

  @IsOptional()
  @IsString()
  adminNote?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  refundToWalletAmount?: number;
}

export class AdminReplyTicketDto {
  @IsString()
  body!: string;
}

export class UpdateTicketStatusDto {
  @IsEnum(TicketStatus)
  status!: TicketStatus;
}

export class CreateBannerDto {
  @IsEnum(BannerPlacement)
  placement!: BannerPlacement;

  @IsOptional()
  @IsString()
  title?: string | null;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsOptional()
  @IsString()
  ctaText?: string | null;

  @IsOptional()
  @IsString()
  ctaUrl?: string | null;

  @IsString()
  imageUrl!: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsString()
  mobileImageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBannerDto {
  @IsOptional()
  @IsEnum(BannerPlacement)
  placement?: BannerPlacement;

  @IsOptional()
  @IsString()
  title?: string | null;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsOptional()
  @IsString()
  ctaText?: string | null;

  @IsOptional()
  @IsString()
  ctaUrl?: string | null;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  mobileImageUrl?: string | null;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateRedirectDto {
  @IsString()
  fromPath!: string;

  @IsString()
  toPath!: string;

  @IsOptional()
  @IsInt()
  statusCode?: number;
}

export class UpdateUserRoleDto {
  @IsEnum(UserRole)
  role!: UserRole;
}

export class AdjustWalletDto {
  @IsInt()
  amount!: number;

  @IsString()
  description!: string;
}

export class UpdateProductSeoDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  basePrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  compareAtPrice?: number | null;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsBoolean()
  isSpecialOffer?: boolean;
}

export class UpsertSiteSettingDto {
  @IsString()
  key!: string;

  @IsObject()
  value!: Record<string, unknown>;
}

export class UpsertCategoryAdminDto {
  @IsString()
  name!: string;

  @IsString()
  slug!: string;

  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  badgeText?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsString()
  seoH1?: string;

  @IsOptional()
  @IsString()
  seoFocusKeyword?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoCanonical?: string;

  @IsOptional()
  @IsBoolean()
  seoNoIndex?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  seoFaqs?: Array<{ question: string; answer: string }>;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpsertBlogPostDto {
  @IsString()
  title!: string;

  @IsString()
  slug!: string;

  @IsOptional()
  @IsString()
  excerpt?: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsString()
  categoryName?: string;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class CreateVideoTestimonialDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  quote?: string;

  @IsOptional()
  @IsString()
  duration?: string;

  @IsString()
  videoUrl!: string;

  @IsString()
  posterUrl!: string;

  @IsOptional()
  @IsString()
  productTitle?: string;

  @IsOptional()
  @IsString()
  productSlug?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateVideoTestimonialDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  quote?: string;

  @IsOptional()
  @IsString()
  duration?: string | null;

  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  posterUrl?: string;

  @IsOptional()
  @IsString()
  productTitle?: string;

  @IsOptional()
  @IsString()
  productSlug?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateAttributeDto {
  @IsString()
  name!: string;

  @IsString()
  slug!: string;

  @IsEnum(AttributeDisplayType)
  displayType!: AttributeDisplayType;
}

export class CreateAttributeValueDto {
  @IsString()
  label!: string;

  @IsString()
  slug!: string;

  @IsOptional()
  @IsString()
  hexColor?: string;
}
