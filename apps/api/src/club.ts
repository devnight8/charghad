import { BadRequestException, Body, Controller, Get, Injectable, Logger, Post, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PrismaService } from './prisma/prisma.service';
import { SmsService } from './sms/sms.service';

type MemberRequest = {user:{userId:string}};

@Controller('club')
export class ClubController {
  constructor(private readonly db:PrismaService) {}

  @Get('offer')
  offer() {
    return this.db.coupon.findFirst({
      where:{isActive:true,expiresAt:{gt:new Date()}, OR:[{startsAt:null},{startsAt:{lte:new Date()}}], code:{startsWith:'PUBLIC-'},
        usageLimit:null},
      select:{code:true,expiresAt:true,value:true,type:true,minOrderAmount:true},
      orderBy:{expiresAt:'asc'},
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  profile(@Request() request:MemberRequest) {
    const userId = request.user.userId;
    return this.db.storeMember.upsert({where:{userId},create:{userId},update:{},
      select:{inviteCode:true,invitedBy:true,reminderAt:true}});
  }

  @UseGuards(JwtAuthGuard)
  @Post('invite')
  async invite(@Request() request:MemberRequest,@Body('code') code:string) {
    const userId = request.user.userId;
    if (typeof code !== 'string') throw new BadRequestException();
    const inviter = await this.db.storeMember.findUnique({where:{inviteCode:code.trim()}});
    if (!inviter || inviter.userId === userId || await this.db.order.count({where:{userId}})) {
      throw new BadRequestException('کد نامعتبر است یا قبلاً سفارش داشته‌اید.');
    }
    const result = await this.db.storeMember.updateMany({where:{userId,invitedBy:null},data:{invitedBy:inviter.userId}});
    if (!result.count) throw new BadRequestException('معرف قبلاً ثبت شده است.');
    return {registered:true};
  }

  @UseGuards(JwtAuthGuard)
  @Post('reminder')
  reminder(@Request() request:MemberRequest,@Body('count') count:number) {
    if (!Number.isInteger(count) || count < 0 || count > 100000) throw new BadRequestException();
    const userId = request.user.userId;
    const data = {cartCount:count,cartUpdatedAt:new Date(),reminderAt:count ? new Date(Date.now()+7200000) : null};
    return this.db.storeMember.upsert({where:{userId},create:{userId,...data},update:data,select:{reminderAt:true}});
  }
}

@Injectable()
export class ReminderWorker {
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  constructor(private readonly db:PrismaService,private readonly sms:SmsService) {}
  onModuleInit() {
    if (process.env.STORE_SMS_ENABLED === 'true') {
      this.timer = setInterval(() => void this.tick(), 60000);
    }
  }
  onModuleDestroy() { clearInterval(this.timer); }

  async tick() {
    if (this.running) return;
    this.running = true;
    try {
      const members = await this.db.storeMember.findMany({where:{reminderAt:{lte:new Date()}},take:50});
      for (const member of members) {
        const {userId,reminderAt,cartUpdatedAt} = member;
        const claimed = await this.db.storeMember.updateMany({where:{userId,reminderAt},data:{reminderAt:null}});
        if (!claimed.count || !cartUpdatedAt || await this.db.order.count({where:{userId,createdAt:{gte:cartUpdatedAt}}})) continue;
        const user = await this.db.user.findUnique({where:{id:userId}});
        if (user?.isActive && !await this.sms.sendNotification(user.phone,'چارقد: خرید شما ناتمام است. ' + process.env.FRONTEND_URL + '/cart')) {
          await this.db.storeMember.updateMany({where:{userId,cartUpdatedAt,reminderAt:null},data:{reminderAt:new Date(Date.now()+3600000)}});
        }
      }
      const alerts = await this.db.stockAlert.findMany({where:{notifiedAt:null,product:{totalStock:{gt:0}}},
        include:{product:{select:{title:true,variants:{select:{id:true,stock:true}}}}}});
      for (const alert of alerts) {
        if (alert.variantId && !alert.product.variants.some(item=>item.id===alert.variantId && item.stock>0)) continue;
        const claimed = await this.db.stockAlert.updateMany({where:{id:alert.id,notifiedAt:null},data:{notifiedAt:new Date()}});
        if (claimed.count && !await this.sms.sendNotification(alert.phone,'چارقد: '+alert.product.title+' '+(alert.variantLabel||'')+' موجود شد.')) {
          await this.db.stockAlert.updateMany({where:{id:alert.id},data:{notifiedAt:null}});
        }
      }
    } catch { Logger.error('Store reminder processing failed'); }
    finally { this.running=false; }
  }
}
