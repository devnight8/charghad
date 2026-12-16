import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateCart(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    const items = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      orderBy: { createdAt: 'asc' },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
            basePrice: true,
            compareAtPrice: true,
            totalStock: true,
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
        },
        variant: {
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
      },
    });

    const formattedItems = items.map((item) => {
      const unitPrice = item.variant?.price ?? item.product.basePrice;
      const availableStock = item.variant ? item.variant.stock : item.product.totalStock;
      return {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice,
        totalPrice: unitPrice * item.quantity,
        availableStock,
        product: item.product,
        variant: item.variant,
      };
    });

    const subtotal = formattedItems.reduce((sum, i) => sum + i.totalPrice, 0);
    const totalQuantity = formattedItems.reduce((sum, i) => sum + i.quantity, 0);

    return {
      id: cart.id,
      items: formattedItems,
      totalQuantity,
      subtotal,
    };
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const cart = await this.getOrCreateCart(userId);

    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: { variants: true },
    });

    if (!product || product.status !== ProductStatus.PUBLISHED) {
      throw new NotFoundException('محصول مورد نظر یافت نشد.');
    }

    let availableStock = product.totalStock;
    if (dto.variantId) {
      const variant = product.variants.find((v) => v.id === dto.variantId && v.isActive);
      if (!variant) {
        throw new NotFoundException('متغیر انتخاب‌شده معتبر نیست.');
      }
      availableStock = variant.stock;
    } else if (product.variants.length > 0) {
      throw new BadRequestException('لطفاً ابتدا سایز/رنگ محصول را انتخاب کنید.');
    }

    const existing = await this.prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId: dto.productId,
        variantId: dto.variantId ?? null,
      },
    });

    const newQuantity = (existing?.quantity ?? 0) + dto.quantity;
    if (newQuantity > availableStock) {
      throw new BadRequestException(`موجودی انبار کافی نیست (موجودی فعلی: ${availableStock} عدد).`);
    }

    if (existing) {
      await this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: dto.productId,
          variantId: dto.variantId ?? null,
          quantity: dto.quantity,
        },
      });
    }

    return this.getCart(userId);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: true, variant: true },
    });

    if (!item) {
      throw new NotFoundException('آیتم مورد نظر در سبد خرید یافت نشد.');
    }

    if (quantity <= 0) {
      await this.prisma.cartItem.delete({ where: { id: item.id } });
      return this.getCart(userId);
    }

    const availableStock = item.variant ? item.variant.stock : item.product.totalStock;
    if (quantity > availableStock) {
      throw new BadRequestException(`موجودی انبار کافی نیست (موجودی فعلی: ${availableStock} عدد).`);
    }

    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });

    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({
      where: { id: itemId, cartId: cart.id },
    });
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getCart(userId);
  }
}
