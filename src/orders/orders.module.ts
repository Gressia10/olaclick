import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CacheModule } from '@nestjs/cache-manager';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersCleanupService } from './orders-cleanup.service';
import { OrderShardingService } from './services/order-sharding.service';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';

@Module({
  imports: [
    SequelizeModule.forFeature([Order, OrderItem]),
    CacheModule.register(),
  ],
  controllers: [OrdersController],
  providers: [
    OrdersService, 
    OrdersCleanupService,
    OrderShardingService,
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
