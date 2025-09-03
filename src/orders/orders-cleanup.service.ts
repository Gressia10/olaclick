import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';

@Injectable()
export class OrdersCleanupService {
  private readonly logger = new Logger(OrdersCleanupService.name);

  constructor(
    @InjectModel(Order)
    private orderModel: typeof Order,
    @InjectModel(OrderItem)
    private orderItemModel: typeof OrderItem,
  ) {}

  @Cron(CronExpression.EVERY_HOUR) // Cada hora
  async cleanupOldOrders() {
    // Inicia la limpieza de las ordenes entregadas hace mas de 24 horas
    this.logger.log('Starting cleanup of old delivered orders...');

    try {
      // Encuentra las ordenes que han sido entregadas hace mas de 24 horas
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

      const oldDeliveredOrders = await this.orderModel.findAll({
        where: {
          status: OrderStatus.DELIVERED,
          updatedAt: {
            [Op.lt]: twentyFourHoursAgo,
          },
        },
      });

      if (oldDeliveredOrders.length === 0) {
        this.logger.log('No old delivered orders found for cleanup');
        return;
      }

      const orderIds = oldDeliveredOrders.map(order => order.id);

      // Elimina los items de la orden primero (foreign key constraint)
      await this.orderItemModel.destroy({
        where: {
          orderId: {
            [Op.in]: orderIds,
          },
        },
      });

      // Elimina las ordenes
      const deletedCount = await this.orderModel.destroy({
        where: {
          id: {
            [Op.in]: orderIds,
          },
        },
      });

      this.logger.log(`Successfully cleaned up ${deletedCount} old delivered orders`);
    } catch (error) {
      this.logger.error('Error during orders cleanup:', error);
    }
  }
}
