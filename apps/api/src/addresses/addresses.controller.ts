import { Body, Controller, Delete, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto } from './dto/address.dto';

@ApiTags('Addresses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('addresses')
export class AddressesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List user shipping addresses' })
  findAll(@Request() req: { user: { userId: string } }) {
    return this.prisma.address.findMany({
      where: { userId: req.user.userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  @Post()
  @ApiOperation({ summary: 'Add a new shipping address' })
  async create(@Request() req: { user: { userId: string } }, @Body() dto: CreateAddressDto) {
    if (dto.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId: req.user.userId },
        data: { isDefault: false },
      });
    }
    return this.prisma.address.create({
      data: { ...dto, userId: req.user.userId },
    });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a shipping address' })
  async remove(@Request() req: { user: { userId: string } }, @Param('id') id: string) {
    await this.prisma.address.deleteMany({
      where: { id, userId: req.user.userId },
    });
    return { deleted: true };
  }
}
