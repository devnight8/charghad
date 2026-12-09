import { Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Wishlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated user wishlist products' })
  findAll(@Request() req: { user: { userId: string } }) {
    return this.prisma.wishlistItem.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
        },
      },
    });
  }

  @Post(':productId')
  @ApiOperation({ summary: 'Toggle a product in authenticated user wishlist' })
  async toggle(
    @Request() req: { user: { userId: string } },
    @Param('productId') productId: string,
  ) {
    const existing = await this.prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: req.user.userId, productId } },
    });

    if (existing) {
      await this.prisma.wishlistItem.delete({
        where: { userId_productId: { userId: req.user.userId, productId } },
      });
      return { saved: false };
    }

    await this.prisma.wishlistItem.create({
      data: { userId: req.user.userId, productId },
    });
    return { saved: true };
  }
}
