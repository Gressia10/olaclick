import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Op } from 'sequelize';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderResponseDto } from './dto/order-response.dto';

@Injectable()
export class OrdersService {
  private readonly CACHE_TTL = 30; // 30 seconds
  private readonly CACHE_KEY = 'orders:all';

  constructor(
    @InjectModel(Order)
    private orderModel: typeof Order,
    @InjectModel(OrderItem)
    private orderItemModel: typeof OrderItem,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async findAll(): Promise<OrderResponseDto[]> {
    // Intenta obtener desde la cache primero
    const cachedOrders = await this.cacheManager.get<OrderResponseDto[]>(this.CACHE_KEY);
    if (cachedOrders) {
      return cachedOrders;
    }

    // Fetch desde la database
    const orders = await this.orderModel.findAll({
      where: {
        status: {
          [Op.ne]: OrderStatus.DELIVERED,
        },
      },
      include: [OrderItem],
      order: [['createdAt', 'DESC']],
    });

    const ordersResponse = orders.map(order => this.mapToResponseDto(order));

    // Guarda en la cache el resultado
    await this.cacheManager.set(this.CACHE_KEY, ordersResponse, this.CACHE_TTL * 1000);

    return ordersResponse;
  }

  async findOne(id: number): Promise<OrderResponseDto> {
    const order = await this.orderModel.findByPk(id, {
      include: [OrderItem],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return this.mapToResponseDto(order);
  }

  async create(createOrderDto: CreateOrderDto): Promise<OrderResponseDto> {
    const transaction = await this.orderModel.sequelize.transaction();

    try {
      // Calcula el total amount
      const totalAmount = createOrderDto.items.reduce(
        (sum, item) => sum + (item.quantity * item.unitPrice),
        0,
      );

      // Crea la orden
      const order = await this.orderModel.create(
        {
          clientName: createOrderDto.clientName,
          status: OrderStatus.INITIATED,
          totalAmount,
        },
        { transaction },
      );

      // Crea los items de la orden
      const orderItems = await Promise.all(
        createOrderDto.items.map(item =>
          this.orderItemModel.create(
            {
              orderId: order.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.quantity * item.unitPrice,
            },
            { transaction },
          ),
        ),
      );

      await transaction.commit();

      // Borra la cache
      await this.cacheManager.del(this.CACHE_KEY);

      // Retorna la orden creada con los items
      const createdOrder = await this.orderModel.findByPk(order.id, {
        include: [OrderItem],
      });

      return this.mapToResponseDto(createdOrder);
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async advanceStatus(id: number): Promise<OrderResponseDto> {
    const order = await this.orderModel.findByPk(id, {
      include: [OrderItem],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    // Define el status progression
    const statusProgression = {
      [OrderStatus.INITIATED]: OrderStatus.SENT,
      [OrderStatus.SENT]: OrderStatus.DELIVERED,
    };

    const nextStatus = statusProgression[order.status];

    if (!nextStatus) {
      throw new BadRequestException(
        `Cannot advance order status from ${order.status}. Order is already delivered or in invalid state.`,
      );
    }

    const transaction = await this.orderModel.sequelize.transaction();

    try {
      if (nextStatus === OrderStatus.DELIVERED) {
        // Elimina items y orden cuando se entrega(delivered)
        await this.orderItemModel.destroy({
          where: { orderId: id },
          transaction,
        });
        await this.orderModel.destroy({
          where: { id },
          transaction,
        });

        await transaction.commit();

        // Elimina la cache
        await this.cacheManager.del(this.CACHE_KEY);

        // Retorna la orden antes de la eliminacion
        return this.mapToResponseDto(order);
      } else {
        // Actualiza el status
        await order.update({ status: nextStatus }, { transaction });
        await transaction.commit();

        // Borra la cache
        await this.cacheManager.del(this.CACHE_KEY);

        // Retorna la orden actualizada
        const updatedOrder = await this.orderModel.findByPk(id, {
          include: [OrderItem],
        });

        return this.mapToResponseDto(updatedOrder);
      }
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  private mapToResponseDto(order: Order): OrderResponseDto {
    return {
      id: order.id,
      clientName: order.clientName,
      status: order.status,
      totalAmount: parseFloat(order.totalAmount.toString()),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: order.items?.map(item => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: parseFloat(item.unitPrice.toString()),
        totalPrice: parseFloat(item.totalPrice.toString()),
      })) || [],
    };
  }
}
