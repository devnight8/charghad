import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module';
import { CouponsController } from './coupons.controller';
import { OrderTrackController } from './order-track.controller';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [CartModule],
  controllers: [OrderTrackController, OrdersController, CouponsController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
