import { Body, Controller, Post } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length, Matches } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class SubmitContactDto {
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  name!: string;

  @Transform(trim)
  @IsString()
  @Matches(/^09\d{9}$/)
  phone!: string;

  @IsIn(['مشاوره انتخاب سایز و پارچه', 'پیگیری سفارش', 'تعویض سایز و مرجوعی', 'سفارش عمده و همکاری'])
  subject!: string;

  @Transform(trim)
  @IsString()
  @Length(1, 3000)
  message!: string;
}

@Controller('contact')
export class ContactController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  submit(@Body() dto: SubmitContactDto) {
    return this.prisma.supportTicket.create({
      data: {
        subject: dto.subject,
        category: 'فرم تماس سایت',
        contactPhone: dto.phone,
        messages: {
          create: {
            senderRole: 'CUSTOMER',
            senderName: dto.name,
            body: dto.message,
          },
        },
      },
      select: { id: true },
    });
  }
}
