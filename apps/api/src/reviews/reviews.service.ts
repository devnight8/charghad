import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, ReviewStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  BulkModerateReviewsDto,
  CreateReviewDto,
  ModerateReviewDto,
  UpdateReviewDto,
} from './dto/review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async getProductReviews(productId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { productId, status: ReviewStatus.APPROVED },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true } },
      },
    });

    const total = reviews.length;
    const avgRating =
      total > 0 ? Number((reviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1)) : 0;
    const recommendPercent =
      total > 0 ? Math.round((reviews.filter((r) => r.isRecommended).length / total) * 100) : 0;

    const breakdown = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));

    return {
      summary: { total, avgRating, recommendPercent, breakdown },
      items: reviews,
    };
  }

  async createReview(userId: string, dto: CreateReviewDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) {
      throw new NotFoundException('محصول مورد نظر یافت نشد.');
    }

    // Check if user actually bought this product
    const paidOrder = await this.prisma.orderItem.findFirst({
      where: {
        productId: dto.productId,
        order: {
          userId,
          status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
        },
      },
    });

    return this.prisma.review.create({
      data: {
        productId: dto.productId,
        userId,
        rating: dto.rating,
        title: dto.title,
        body: dto.body,
        isRecommended: dto.isRecommended ?? true,
        isVerifiedBuyer: Boolean(paidOrder),
        status: ReviewStatus.PENDING,
      },
    });
  }

  async vote(reviewId: string, helpful: boolean) {
    return this.prisma.review.update({
      where: { id: reviewId },
      data: helpful ? { helpfulYes: { increment: 1 } } : { helpfulNo: { increment: 1 } },
    });
  }

  async moderate(reviewId: string, dto: ModerateReviewDto, actorId?: string) {
    const review = await this.prisma.review.update({
      where: { id: reviewId },
      data: {
        status: dto.status,
        ...(dto.storeReply !== undefined
          ? { storeReply: dto.storeReply, storeRepliedAt: new Date() }
          : {}),
        ...(dto.status === 'REJECTED'
          ? { rejectionReason: dto.rejectionReason || null }
          : { rejectionReason: null }),
      },
    });

    // Recompute product rating aggregates
    await this.recalculateProductRating(review.productId);
    await this.prisma.auditLog.create({
      data: {
        actorId,
        actorName: 'مدیر فروشگاه',
        action: dto.status === 'APPROVED' ? 'REVIEW_APPROVED' : dto.status === 'REJECTED' ? 'REVIEW_REJECTED' : 'REVIEW_MODERATED',
        entityType: 'REVIEW',
        entityId: reviewId,
        details: dto.status === 'REJECTED'
          ? `نظر رد شد${dto.rejectionReason ? ` — ${dto.rejectionReason}` : ''}`
          : 'نظر تایید شد',
      },
    });

    return review;
  }

  async updateReview(reviewId: string, dto: UpdateReviewDto, actorId?: string) {
    const review = await this.prisma.review.update({
      where: { id: reviewId },
      data: {
        ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
        ...(dto.title !== undefined ? { title: dto.title || null } : {}),
        body: dto.body,
        ...(dto.isRecommended !== undefined ? { isRecommended: dto.isRecommended } : {}),
        ...(dto.storeReply !== undefined
          ? { storeReply: dto.storeReply, storeRepliedAt: dto.storeReply ? new Date() : null }
          : {}),
        ...(dto.rejectionReason !== undefined ? { rejectionReason: dto.rejectionReason || null } : {}),
      },
    });
    await this.recalculateProductRating(review.productId);
    await this.prisma.auditLog.create({
      data: {
        actorId,
        actorName: 'مدیر فروشگاه',
        action: 'REVIEW_UPDATED',
        entityType: 'REVIEW',
        entityId: reviewId,
        details: 'متن، امتیاز، پاسخ یا دلیل رد نظر ویرایش شد',
      },
    });
    return review;
  }

  async deleteReview(reviewId: string, actorId?: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { productId: true },
    });
    if (!review) throw new NotFoundException('نظر مورد نظر یافت نشد.');

    await this.prisma.review.delete({ where: { id: reviewId } });
    await this.recalculateProductRating(review.productId);
    await this.prisma.auditLog.create({
      data: {
        actorId,
        actorName: 'مدیر فروشگاه',
        action: 'REVIEW_DELETED',
        entityType: 'REVIEW',
        entityId: reviewId,
        details: 'نظر مشتری به‌طور دائم حذف شد',
      },
    });
    return { deleted: true };
  }

  async bulkModerate(dto: BulkModerateReviewsDto, actorId?: string) {
    if (!dto.ids.length) return { updated: 0 };

    const result = await this.prisma.review.updateMany({
      where: { id: { in: dto.ids } },
      data: {
        status: dto.status,
        ...(dto.storeReply !== undefined
          ? { storeReply: dto.storeReply, storeRepliedAt: new Date() }
          : {}),
        ...(dto.status === 'REJECTED'
          ? { rejectionReason: dto.rejectionReason || null }
          : { rejectionReason: null }),
      },
    });

    const affected = await this.prisma.review.findMany({
      where: { id: { in: dto.ids } },
      select: { productId: true },
      distinct: ['productId'],
    });
    await Promise.all(affected.map((item) => this.recalculateProductRating(item.productId)));
    await this.prisma.auditLog.create({
      data: {
        actorId,
        actorName: 'مدیر فروشگاه',
        action: dto.status === 'APPROVED' ? 'REVIEWS_BULK_APPROVED' : 'REVIEWS_BULK_REJECTED',
        entityType: 'REVIEW',
        details: `${result.count} نظر به صورت گروهی ${dto.status === 'APPROVED' ? 'تایید' : 'رد'} شد`,
      },
    });

    return { updated: result.count };
  }

  private async recalculateProductRating(productId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { productId, status: ReviewStatus.APPROVED },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await this.prisma.product.update({
      where: { id: productId },
      data: {
        ratingAvg: Number((agg._avg.rating ?? 0).toFixed(1)),
        ratingCount: agg._count.rating,
      },
    });
  }
}
