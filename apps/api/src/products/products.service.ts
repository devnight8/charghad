import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProductStatus, ReviewStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/admin-catalog.dto';

export interface ProductQueryParams {
  categorySlug?: string;
  search?: string;
  specialOffer?: boolean;
  length?: string;
  dimension?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params: ProductQueryParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(48, Math.max(1, params.limit || 12));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.PUBLISHED,
      ...(params.specialOffer ? { isSpecialOffer: true } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: 'insensitive' } },
              { shortDescription: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(params.categorySlug
        ? {
            categories: {
              some: {
                category: { slug: params.categorySlug },
              },
            },
          }
        : {}),
      ...(params.length || params.dimension
        ? {
            AND: [
              ...(params.length
                ? [{
                    variants: {
                      some: {
                        isActive: true,
                        attributes: {
                          some: {
                            attributeValue: {
                              slug: params.length,
                              attribute: { slug: 'length-type' },
                            },
                          },
                        },
                      },
                    },
                  }]
                : []),
              ...(params.dimension
                ? [{
                    variants: {
                      some: {
                        isActive: true,
                        attributes: {
                          some: {
                            attributeValue: {
                              slug: params.dimension,
                              attribute: { slug: 'dimension' },
                            },
                          },
                        },
                      },
                    },
                  }]
                : []),
            ],
          }
        : {}),
      ...(params.minPrice !== undefined || params.maxPrice !== undefined
        ? {
            basePrice: {
              ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
              ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {}),
            },
          }
        : {}),
    };

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (params.sort) {
      case 'popular':
        orderBy = { soldCount: 'desc' };
        break;
      case 'rating':
        orderBy = { ratingAvg: 'desc' };
        break;
      case 'price_asc':
        orderBy = { basePrice: 'asc' };
        break;
      case 'price_desc':
        orderBy = { basePrice: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          images: { orderBy: { sortOrder: 'asc' }, take: 4 },
          categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
          variants: {
            where: { isActive: true },
            include: {
              attributes: {
                include: {
                  attributeValue: { include: { attribute: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        sizeGuide: true,
        categories: {
          include: {
            category: {
              include: { parent: true },
            },
          },
        },
        variants: {
          where: { isActive: true },
          include: {
            attributes: {
              include: {
                attributeValue: {
                  include: { attribute: true },
                },
              },
            },
          },
        },
        reviews: {
          where: { status: ReviewStatus.APPROVED },
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!product || product.status !== ProductStatus.PUBLISHED) {
      throw new NotFoundException('محصول مورد نظر یافت نشد.');
    }

    return product;
  }

  async create(dto: CreateProductDto) {
    const totalStock = dto.variants?.reduce((sum, v) => sum + v.stock, 0) ?? 0;
    const discountPercent =
      dto.compareAtPrice && dto.compareAtPrice > dto.basePrice
        ? Math.round(((dto.compareAtPrice - dto.basePrice) / dto.compareAtPrice) * 100)
        : null;

    return this.prisma.product.create({
      data: {
        title: dto.title,
        slug: dto.slug,
        sku: dto.sku,
        accountingCode: dto.accountingCode,
        shortDescription: dto.shortDescription,
        description: dto.description,
        basePrice: dto.basePrice,
        compareAtPrice: dto.compareAtPrice,
        discountPercent,
        totalStock,
        productType: dto.productType,
        status: dto.status,
        isSpecialOffer: dto.isSpecialOffer ?? false,
        categories: dto.categoryIds?.length
          ? {
              create: dto.categoryIds.map((categoryId, idx) => ({
                categoryId,
                isPrimary: idx === 0,
              })),
            }
          : undefined,
        variants: dto.variants?.length
          ? {
              create: dto.variants.map((v) => ({
                sku: v.sku,
                accountingCode: v.accountingCode,
                price: v.price,
                compareAtPrice: v.compareAtPrice,
                stock: v.stock,
                attributes: v.attributeValueIds?.length
                  ? {
                      create: v.attributeValueIds.map((attributeValueId) => ({
                        attributeValueId,
                      })),
                    }
                  : undefined,
              })),
            }
          : undefined,
      },
      include: { variants: true, categories: true },
    });
  }

  async archive(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED },
    });
  }
}
