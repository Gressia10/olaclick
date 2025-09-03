import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Order, OrderStatus } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { Op } from 'sequelize';

@Injectable()
//Particionamiento de datos (sharding), para la escalabilidad, para distribuir la carga de 
// datos entre múltiples "shards" o particiones.
export class OrderShardingService {
  private readonly logger = new Logger(OrderShardingService.name);
  private readonly SHARD_COUNT = 4; // 4 shards para distribuir la carga

  constructor(
    @InjectModel(Order)
    private orderModel: typeof Order,
    @InjectModel(OrderItem)
    private orderItemModel: typeof OrderItem,
  ) {}

  /**
   * Determina el shard basado en el ID de la orden
   */
  private getShardKey(orderId: number): number {
    return orderId % this.SHARD_COUNT;
  }

  /**
   * Determina el shard basado en el nombre del cliente (para búsquedas)
   */
  private getShardKeyByClient(clientName: string): number {
    // Hash simple del nombre del cliente
    let hash = 0;
    for (let i = 0; i < clientName.length; i++) {
      const char = clientName.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convierte a 32-bit integer
    }
    return Math.abs(hash) % this.SHARD_COUNT;
  }

  /**
   * Busca una orden por ID usando sharding
   */
  async findOrderById(orderId: number): Promise<Order | null> {
    const shardKey = this.getShardKey(orderId);
    
    try {
      this.logger.debug(`Searching order ${orderId} in shard ${shardKey}`);
      
      const order = await this.orderModel.findByPk(orderId, {
        include: [OrderItem],
        // En un sistema real, aquí especificarías la conexión del shard
        // connection: this.getShardConnection(shardKey)
      });

      return order;
    } catch (error) {
      this.logger.error(`Error finding order ${orderId} in shard ${shardKey}:`, error);
      throw error;
    }
  }

  /**
   * Busca órdenes por cliente usando sharding
   */
  async findOrdersByClient(clientName: string): Promise<Order[]> {
    const shardKey = this.getShardKeyByClient(clientName);
    
    try {
      this.logger.debug(`Searching orders for client ${clientName} in shard ${shardKey}`);
      
      const orders = await this.orderModel.findAll({
        where: {
          clientName: {
            [Op.iLike]: `%${clientName}%` // Búsqueda case-insensitive
          },
          status: {
            [Op.ne]: OrderStatus.DELIVERED,
          },
        },
        include: [OrderItem],
        order: [['createdAt', 'DESC']],
        // En un sistema real, aquí especificarías la conexión del shard
        // connection: this.getShardConnection(shardKey)
      });

      return orders;
    } catch (error) {
      this.logger.error(`Error finding orders for client ${clientName} in shard ${shardKey}:`, error);
      throw error;
    }
  }

  /**
   * Busca todas las órdenes activas distribuyendo la carga entre shards
   */
  async findAllActiveOrders(): Promise<Order[]> {
    try {
      this.logger.debug('Searching all active orders across shards');
      
      // En un sistema real, ejecutarías consultas paralelas en todos los shards
      const allOrders = await this.orderModel.findAll({
        where: {
          status: {
            [Op.ne]: OrderStatus.DELIVERED,
          },
        },
        include: [OrderItem],
        order: [['createdAt', 'DESC']],
      });

      // Simula distribución por shards
      const shardedOrders = this.distributeOrdersByShards(allOrders);
      
      this.logger.debug(`Found ${allOrders.length} active orders distributed across ${this.SHARD_COUNT} shards`);
      
      return allOrders;
    } catch (error) {
      this.logger.error('Error finding all active orders:', error);
      throw error;
    }
  }

  /**
   * Crea una nueva orden asignándola a un shard
   */
  async createOrderInShard(orderData: Partial<Order>): Promise<Order> {
    try {
      // En un sistema real, determinarías el shard basado en algún criterio
      // Por ejemplo, round-robin, hash del cliente, etc.
      const shardKey = this.determineShardForNewOrder(orderData);
      
      this.logger.debug(`Creating order in shard ${shardKey}`);
      
      const order = await this.orderModel.create(orderData, {
        // En un sistema real, aquí especificarías la conexión del shard
        // connection: this.getShardConnection(shardKey)
      });

      return order;
    } catch (error) {
      this.logger.error(`Error creating order in shard:`, error);
      throw error;
    }
  }

  /**
   * Actualiza el estado de una orden en su shard correspondiente
   */
  async updateOrderStatusInShard(orderId: number, status: OrderStatus): Promise<Order | null> {
    const shardKey = this.getShardKey(orderId);
    
    try {
      this.logger.debug(`Updating order ${orderId} status to ${status} in shard ${shardKey}`);
      
      const order = await this.orderModel.findByPk(orderId);
      if (!order) {
        return null;
      }

      await order.update({ status });
      
      return order;
    } catch (error) {
      this.logger.error(`Error updating order ${orderId} status in shard ${shardKey}:`, error);
      throw error;
    }
  }

  /**
   * Elimina una orden de su shard correspondiente
   */
  async deleteOrderFromShard(orderId: number): Promise<boolean> {
    const shardKey = this.getShardKey(orderId);
    
    try {
      this.logger.debug(`Deleting order ${orderId} from shard ${shardKey}`);
      
      // Elimina items primero (foreign key constraint)
      await this.orderItemModel.destroy({
        where: { orderId },
      });

      // Elimina la orden
      const deletedCount = await this.orderModel.destroy({
        where: { id: orderId },
      });

      return deletedCount > 0;
    } catch (error) {
      this.logger.error(`Error deleting order ${orderId} from shard ${shardKey}:`, error);
      throw error;
    }
  }

  /**
   * Determina el shard para una nueva orden
   */
  private determineShardForNewOrder(orderData: Partial<Order>): number {
    // Estrategia: Round-robin simple
    // En producción, podrías usar hash del cliente, fecha, etc.
    const timestamp = Date.now();
    return timestamp % this.SHARD_COUNT;
  }

  /**
   * Distribuye órdenes por shards (simulación)
   */
  private distributeOrdersByShards(orders: Order[]): Record<number, Order[]> {
    const shardedOrders: Record<number, Order[]> = {};
    
    // Inicializa arrays para cada shard
    for (let i = 0; i < this.SHARD_COUNT; i++) {
      shardedOrders[i] = [];
    }
    
    // Distribuye órdenes por shard
    orders.forEach(order => {
      const shardKey = this.getShardKey(order.id);
      shardedOrders[shardKey].push(order);
    });
    
    return shardedOrders;
  }
}
