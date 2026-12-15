import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { HesabaDelivery } from './hesaba';
import { PaymentsService } from './payments.service';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, HesabaDelivery],
  exports: [PaymentsService],
})
export class PaymentsModule {}
