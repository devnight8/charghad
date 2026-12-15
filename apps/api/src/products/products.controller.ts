import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Request, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PREVIEW_PAGE_EDITOR } from '../auth/preview-admin';
import { sanitizePreviewHtml, validatePreviewSlug, validatePreviewUrls } from '../admin/preview-content';
import { CreateProductDto, UpdateProductDto } from './dto/admin-catalog.dto';
import { ProductsService } from './products.service';

type CatalogRequest = { user: { previewPageEditor?: boolean } };

function previewProduct<T extends CreateProductDto | UpdateProductDto>(dto: T): T {
  validatePreviewSlug(dto.slug);
  validatePreviewUrls(...(dto.imageUrls ?? []));
  return typeof dto.description === 'string'
    ? { ...dto, description: sanitizePreviewHtml(dto.description) }
    : dto;
}

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Create a new product with categories and variants' })
  create(@Request() req: CatalogRequest, @Body() dto: CreateProductDto) {
    return this.productsService.create(req.user.previewPageEditor ? previewProduct(dto) : dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @SetMetadata(PREVIEW_PAGE_EDITOR, true)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Update full product content, pricing, categories, images & variants' })
  update(@Request() req: CatalogRequest, @Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, req.user.previewPageEditor ? previewProduct(dto) : dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Archive/soft-delete a product' })
  archive(@Param('id') id: string) {
    return this.productsService.archive(id);
  }

  @Get()
  @ApiOperation({ summary: 'List published products with category, price, attribute & sort filters' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'includeDescendants', required: false, type: Boolean })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'specialOffer', required: false, type: Boolean })
  @ApiQuery({ name: 'length', required: false })
  @ApiQuery({ name: 'dimension', required: false })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'sort', required: false, enum: ['newest', 'popular', 'rating', 'price_asc', 'price_desc'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('specialOffer') specialOffer?: string,
    @Query('length') length?: string,
    @Query('dimension') dimension?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('sort') sort?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('includeDescendants') includeDescendants?: string,
  ) {
    return this.productsService.findAll({
      categorySlug: category,
      includeDescendants: includeDescendants === 'true',
      search,
      specialOffer: specialOffer === 'true',
      length,
      dimension,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Get('lookup/wishlist')
  findWishlistProducts(@Query('ids') ids?: string, @Query('slugs') slugs?: string) {
    const values = (input: unknown) => typeof input === 'string' ? input.split(',').filter(Boolean).slice(0, 40) : [];
    return this.productsService.findWishlistProducts(values(ids), values(slugs));
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get full product details by slug (with variants, images, size guide & reviews)' })
  findBySlug(@Param('slug') slug: string) {
    return this.productsService.findBySlug(slug);
  }
}
