import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, ReviewStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto, ModerateReviewDto } from './dto/review.dto';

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

  async moderate(reviewId: string, dto: ModerateReviewDto) {
    const review = await this.prisma.review.update({
      where: { id: reviewId },
      data: {
        status: dto.status,
        ...(dto.storeReply !== undefined
          ? { storeReply: dto.storeReply, storeRepliedAt: new Date() }
          : {}),
      },
    });

    // Recompute product rating aggregates
    const agg = await this.prisma.review.aggregate({
      where: { productId: review.productId, status: ReviewStatus.APPROVED },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.product.update({
      where: { id: review.productId },
      data: {
        ratingAvg: Number((agg._avg.rating ?? 0).toFixed(1)),
        ratingCount: agg._count.rating,
      },
    });

    return review;
  }
}
