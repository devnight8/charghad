import { Body, Controller, Post, Req } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length, Matches } from 'class-validator';
import { assertRateLimit, getClientIp } from '../common/rate-limit';
import { PrismaService } from '../prisma/prisma.service';
import { AdminAlertService } from '../sms/admin-alert.service';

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly adminAlerts: AdminAlertService,
  ) {}

  @Post()
  async submit(@Body() dto: SubmitContactDto, @Req() req: { ip?: string; socket?: { remoteAddress?: string } }) {
    assertRateLimit(`contact:ip:${getClientIp(req)}`, 5, 10 * 60 * 1000);
    assertRateLimit(`contact:phone:${dto.phone}`, 3, 10 * 60 * 1000);
    const created = await this.prisma.supportTicket.create({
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
    void this.adminAlerts.notify(
      'newTicket',
      `📩 پیام جدید از فرم تماس سایت\nنام: ${dto.name} (${dto.phone})\nموضوع: ${dto.subject}`,
    );
    return created;
  }
}
