import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('SiteConfig')
@Controller('site-config')
export class SiteConfigController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Get live public site settings, SEO metadata, banners & videos' })
  async getPublicConfig() {
    const [settingsRows, banners, videos] = await Promise.all([
      this.prisma.siteSetting.findMany({
        where: {
          OR: [
            { key: { in: ['general', 'seo', 'shipping', 'header', 'footer', 'storefrontUx'] } },
            { key: { startsWith: 'page-content:' } },
          ],
        },
      }),
      this.prisma.banner.findMany({
        where: { isActive: true },
        orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.videoTestimonial.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);

    const settings: Record<string, Record<string, unknown>> = {};
    for (const row of settingsRows) {
      settings[row.key] = (row.value as Record<string, unknown>) || {};
    }

    return { settings, banners, videos };
  }

  @Get('articles')
  listPublishedArticles() {
    return this.prisma.blogPost.findMany({
      where: { isPublished: true },
      orderBy: [{ publishedAt: 'desc' }, { slug: 'asc' }],
      select: {
        slug: true, title: true, excerpt: true, coverImageUrl: true,
        categoryName: true, publishedAt: true, updatedAt: true,
      },
    });
  }

  @Get('articles/:slug')
  async getPublishedArticle(@Param('slug') slug: string) {
    const article = await this.prisma.blogPost.findUnique({
      where: { slug, isPublished: true },
      select: {
        slug: true, title: true, excerpt: true, coverImageUrl: true,
        categoryName: true, publishedAt: true, updatedAt: true,
        content: true, seoTitle: true, seoDescription: true,
      },
    });
    if (!article) throw new NotFoundException('مقاله یافت نشد.');
    return article;
  }

  @Get('redirects')
  @ApiOperation({ summary: 'List all 301 SEO redirects for edge middleware caching' })
  listRedirects() {
    return this.prisma.seoRedirect.findMany({
      select: { fromPath: true, toPath: true, statusCode: true },
    });
  }

  @Get('redirect')
  @ApiOperation({ summary: 'Check if a path has a 301 SEO redirect configured in Admin' })
  async checkRedirect(@Query('path') path?: string) {
    if (!path) return { match: false };
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const found = await this.prisma.seoRedirect.findUnique({
      where: { fromPath: normalized },
    });
    if (!found) return { match: false };
    return { match: true, toPath: found.toPath, statusCode: found.statusCode };
  }
}
