import { createClient } from 'redis';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from '../products/dto/admin-catalog.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly cache = createClient({
    socket: {
      host: process.env.REDIS_HOST?.replace(/^localhost$/, '127.0.0.1') || '127.0.0.1',
      port: Number(process.env.REDIS_PORT || 6379), connectTimeout: 800, reconnectStrategy:false,
    },
    disableOfflineQueue:true,
  }).on('error', () => {});

  onModuleDestroy() {
    if (this.cache.isOpen) this.cache.destroy();
  }

  async findAll(onlyFeatured = false) {
    if (!process.env.REDIS_HOST) return this.loadCategories(onlyFeatured);
    const key = 'charghad:categories:v1:' + onlyFeatured;
    try {
      if (!this.cache.isOpen) await this.cache.connect();
      const value = await this.cache.get(key);
      if (value) return JSON.parse(value);
    } catch { return this.loadCategories(onlyFeatured); }
    const categories = await this.loadCategories(onlyFeatured);
    await this.cache.set(key, JSON.stringify(categories), { EX: 30 }).catch(() => {});
    return categories;
  }

  private loadCategories(onlyFeatured: boolean) {
    return this.prisma.category.findMany({
      where: {
        isActive: true,
        ...(onlyFeatured ? { isFeatured: true } : { parentId: null }),
      },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { products: true },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!category || !category.isActive) {
      throw new NotFoundException('دسته‌بندی مورد نظر یافت نشد.');
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: dto });
  }

  async deactivate(id: string) {
    return this.prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
