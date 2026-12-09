import { Controller, Get, Query } from '@nestjs/common';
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
      this.prisma.siteSetting.findMany(),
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
