import {
  BadRequestException, Controller, Get, Header, NotFoundException, Param, Post, Query,
  StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import { createHash } from 'crypto';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

const maxImageBytes = 5 * 1024 * 1024;
const pageSize = 24;
const mediaId = /^[a-f0-9]{64}$/;
const metadata = { id: true, name: true, mimeType: true, size: true, createdAt: true } as const;

function imageType(data: Buffer) {
  if (data.length < 16) return;
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (['GIF87a', 'GIF89a'].includes(data.toString('ascii', 0, 6))) return 'image/gif';
}

@Controller('media')
export class MediaController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Header('Cache-Control', 'no-store')
  async list(@Query('cursor') cursor?: string) {
    if (cursor !== undefined && !mediaId.test(cursor)) throw new BadRequestException('نشانگر صفحه معتبر نیست.');
    const images = await this.prisma.mediaImage.findMany({
      select: metadata,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: pageSize + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    const items = images.slice(0, pageSize);
    return { items, cursor: images.length > pageSize ? items[items.length - 1].id : null };
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: maxImageBytes, files: 1, fields: 0 } }))
  async upload(@UploadedFile() file?: { originalname: string; buffer: Buffer }) {
    const data = file?.buffer;
    const mimeType = data && imageType(data);
    if (!file || !data || !mimeType || data.length > maxImageBytes) {
      throw new BadRequestException('فایل تصویر JPG، PNG، WebP یا GIF تا ۵ مگابایت انتخاب کنید.');
    }

    // Multipart filenames may be read as Latin-1 even when the browser sends UTF-8.
    const utf8Name = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const name = (utf8Name.includes('\ufffd') ? file.originalname : utf8Name).slice(0, 240);
    const id = createHash('sha256').update(data).digest('hex');
    return this.prisma.mediaImage.upsert({
      where: { id },
      update: {},
      create: { id, name, mimeType, size: data.length, data: new Uint8Array(data) },
      select: metadata,
    });
  }

  @Get(':id')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async image(@Param('id') id: string) {
    if (!mediaId.test(id)) throw new NotFoundException();
    const image = await this.prisma.mediaImage.findUnique({
      where: { id },
      select: { data: true, mimeType: true, size: true },
    });
    if (!image) throw new NotFoundException();
    return new StreamableFile(Buffer.from(image.data), { type: image.mimeType, length: image.size });
  }
}
