import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ProductStatus, ReviewStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto/admin-catalog.dto';

export interface ProductQueryParams {
  categorySlug?: string;
  includeDescendants?: boolean;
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

  findWishlistProducts(ids: string[], slugs: string[]) {
    return this.prisma.product.findMany({
      where: { status: ProductStatus.PUBLISHED, OR: [{ id: { in: ids } }, { slug: { in: slugs } }] },
      select: {
        id: true,
        slug: true,
        title: true,
        basePrice: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1, select: { url: true } },
      },
    });
  }

  async findAll(params: ProductQueryParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(48, Math.max(1, params.limit || 12));
    const skip = (page - 1) * limit;
    const categoryIds = params.categorySlug && params.includeDescendants
      ? await this.getCategoryTreeIds(params.categorySlug)
      : undefined;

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
                ...(categoryIds ? { categoryId: { in: categoryIds } } : { category: { slug: params.categorySlug } }),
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
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 4 },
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

  private async getCategoryTreeIds(slug: string) {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, parentId: true },
    });
    const root = categories.find((category) => category.slug === slug);
    if (!root) return [];
    const ids = new Set([root.id]);
    for (const id of ids) {
      for (const category of categories) {
        if (category.parentId === id) ids.add(category.id);
      }
    }
    return [...ids];
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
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
    const totalStock = dto.variants?.length
      ? dto.variants.reduce((sum, v) => sum + v.stock, 0)
      : (dto.totalStock ?? 0);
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
        ...(dto.specs !== undefined
          ? { specs: dto.specs.map((spec) => ({ label: spec.label, value: spec.value })) }
          : {}),
        basePrice: dto.basePrice,
        compareAtPrice: dto.compareAtPrice,
        discountPercent,
        totalStock,
        productType: dto.productType,
        status: dto.status,
        seoTitle: dto.seoTitle,
        seoDescription: dto.seoDescription,
        isFeatured: dto.isFeatured ?? false,
        isSpecialOffer: dto.isSpecialOffer ?? false,
        images: dto.imageUrls?.length
          ? {
              create: dto.imageUrls
                .map((url) => url.trim())
                .filter(Boolean)
                .map((url, sortOrder) => ({
                  url,
                  alt: dto.title,
                  sortOrder,
                  isPrimary: sortOrder === 0,
                })),
            }
          : undefined,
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

  async update(id: string, dto: UpdateProductDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.product.findUnique({
        where: { id },
        include: { variants: true },
      });
      if (!current) throw new NotFoundException('محصول مورد نظر یافت نشد.');

      if (dto.variantUpdates?.length) {
        const ownedVariantIds = new Set(current.variants.map((variant) => variant.id));
        if (dto.variantUpdates.some((variant) => !ownedVariantIds.has(variant.id))) {
          throw new NotFoundException('یکی از تنوع‌های انتخاب‌شده متعلق به این محصول نیست.');
        }
        for (const variant of dto.variantUpdates) {
          const { id: variantId, ...data } = variant;
          await tx.productVariant.update({ where: { id: variantId }, data });
        }
      }

      if (dto.categoryIds !== undefined) {
        await tx.productCategory.deleteMany({ where: { productId: id } });
        if (dto.categoryIds.length) {
          await tx.productCategory.createMany({
            data: dto.categoryIds.map((categoryId, index) => ({
              productId: id,
              categoryId,
              isPrimary: index === 0,
            })),
          });
        }
      }

      if (dto.imageUrls !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        const images = dto.imageUrls.map((url) => url.trim()).filter(Boolean);
        if (images.length) {
          await tx.productImage.createMany({
            data: images.map((url, sortOrder) => ({
              productId: id,
              url,
              alt: dto.title ?? current.title,
              sortOrder,
              isPrimary: sortOrder === 0,
            })),
          });
        }
      }

      const updatedVariants = current.variants.map((variant) => {
        const edit = dto.variantUpdates?.find((item) => item.id === variant.id);
        return { ...variant, ...edit };
      });
      const activeVariants = updatedVariants.filter((variant) => variant.isActive !== false);
      const nextBasePrice =
        dto.variantUpdates?.length && activeVariants.length
          ? Math.min(...activeVariants.map((variant) => variant.price))
          : (dto.basePrice ?? current.basePrice);
      const nextStock = dto.variantUpdates?.length
        ? updatedVariants.reduce((sum, variant) => sum + variant.stock, 0)
        : (dto.totalStock ?? current.totalStock);
      const nextCompareAtPrice =
        dto.compareAtPrice !== undefined ? dto.compareAtPrice : current.compareAtPrice;
      const discountPercent =
        nextCompareAtPrice && nextCompareAtPrice > nextBasePrice
          ? Math.round(((nextCompareAtPrice - nextBasePrice) / nextCompareAtPrice) * 100)
          : null;

      return tx.product.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.sku !== undefined ? { sku: dto.sku } : {}),
          ...(dto.accountingCode !== undefined ? { accountingCode: dto.accountingCode } : {}),
          ...(dto.shortDescription !== undefined ? { shortDescription: dto.shortDescription } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.specs !== undefined
            ? { specs: dto.specs.map((spec) => ({ label: spec.label, value: spec.value })) }
            : {}),
          ...(dto.basePrice !== undefined || dto.variantUpdates?.length
            ? { basePrice: nextBasePrice }
            : {}),
          ...(dto.compareAtPrice !== undefined ? { compareAtPrice: dto.compareAtPrice } : {}),
          ...(dto.basePrice !== undefined || dto.compareAtPrice !== undefined || dto.variantUpdates?.length
            ? { discountPercent }
            : {}),
          ...(dto.variantUpdates?.length || dto.totalStock !== undefined
            ? { totalStock: nextStock }
            : {}),
          ...(dto.productType !== undefined ? { productType: dto.productType } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.isSpecialOffer !== undefined ? { isSpecialOffer: dto.isSpecialOffer } : {}),
          ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
          ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
          ...(dto.seoDescription !== undefined ? { seoDescription: dto.seoDescription } : {}),
        },
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          categories: { include: { category: true } },
          variants: {
            include: { attributes: { include: { attributeValue: { include: { attribute: true } } } } },
          },
        },
      });
    });
  }

  async archive(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED },
    });
  }
}
