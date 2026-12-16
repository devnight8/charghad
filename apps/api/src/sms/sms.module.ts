import { Global, Module } from '@nestjs/common';
import { AdminAlertService } from './admin-alert.service';
import { SmsService } from './sms.service';

@Global()
@Module({
  providers: [SmsService, AdminAlertService],
  exports: [SmsService, AdminAlertService],
})
export class SmsModule {}
