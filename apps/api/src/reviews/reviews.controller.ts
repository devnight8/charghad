import { Body, Controller, Delete, Get, Param, Patch, Post, Req, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { assertRateLimit, getClientIp } from '../common/rate-limit';
import { ReviewsService } from './reviews.service';
import {
  BulkModerateReviewsDto,
  CreateReviewDto,
  ModerateReviewDto,
  UpdateReviewDto,
  VoteReviewDto,
} from './dto/review.dto';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get Digikala-style review summary and approved reviews for a product' })
  getProductReviews(@Param('productId') productId: string) {
    return this.reviewsService.getProductReviews(productId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a new product review (auto-detects verified buyer)' })
  create(@Request() req: { user: { userId: string } }, @Body() dto: CreateReviewDto) {
    assertRateLimit(`review-create:user:${req.user.userId}`, 10, 60 * 60 * 1000);
    return this.reviewsService.createReview(req.user.userId, dto);
  }

  @Post(':id/vote')
  @ApiOperation({ summary: 'Vote whether a review was helpful (بله/خیر)' })
  vote(
    @Param('id') id: string,
    @Body() dto: VoteReviewDto,
    @Req() req: { ip?: string; socket?: { remoteAddress?: string } },
  ) {
    assertRateLimit(`review-vote:ip:${getClientIp(req)}`, 20, 10 * 60 * 1000);
    assertRateLimit(`review-vote:ip:${getClientIp(req)}:review:${id}`, 2, 60 * 60 * 1000);
    return this.reviewsService.vote(id, dto.helpful);
  }

  @Patch(':id/moderate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Approve/reject review and post store reply (پاسخ فروشگاه)' })
  moderate(@Request() req: { user: { userId: string } }, @Param('id') id: string, @Body() dto: ModerateReviewDto) {
    return this.reviewsService.moderate(id, dto, req.user.userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Edit a customer review' })
  updateReview(@Request() req: { user: { userId: string } }, @Param('id') id: string, @Body() dto: UpdateReviewDto) {
    return this.reviewsService.updateReview(id, dto, req.user.userId);
  }

  @Post('bulk-moderate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Bulk approve/reject customer reviews' })
  bulkModerate(@Request() req: { user: { userId: string } }, @Body() dto: BulkModerateReviewsDto) {
    return this.reviewsService.bulkModerate(dto, req.user.userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Permanently delete a customer review' })
  deleteReview(@Request() req: { user: { userId: string } }, @Param('id') id: string) {
    return this.reviewsService.deleteReview(id, req.user.userId);
  }
}
