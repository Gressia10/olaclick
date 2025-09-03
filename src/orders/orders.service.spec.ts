import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/sequelize';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { OrdersService } from './orders.service';
import { OrderShardingService } from './services/order-sharding.service';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderModel: any;
  let orderItemModel: any;
  let cacheManager: any;
  let orderSharding: any;

  const mockOrder = {
    id: 1,
    clientName: 'Ana López',
    status: OrderStatus.INITIATED,
    totalAmount: 110,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: [
      {
        id: 1,
        orderId: 1,
        description: 'Ceviche',
        quantity: 2,
        unitPrice: 50,
        totalPrice: 100,
      },
      {
        id: 2,
        orderId: 1,
        description: 'Chicha morada',
        quantity: 1,
        unitPrice: 10,
        totalPrice: 10,
      },
    ],
  };

  const mockCreateOrderDto: CreateOrderDto = {
    clientName: 'Ana López',
    items: [
      { description: 'Ceviche', quantity: 2, unitPrice: 50 },
      { description: 'Chicha morada', quantity: 1, unitPrice: 10 },
    ],
  };

  beforeEach(async () => {
    const mockOrderModel = {
      findAll: jest.fn(),
      findByPk: jest.fn(),
      create: jest.fn(),
      destroy: jest.fn(),
      sequelize: {
        transaction: jest.fn(),
      },
    };

    const mockOrderItemModel = {
      create: jest.fn(),
      destroy: jest.fn(),
    };

    const mockCacheManager = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    const mockOrderSharding = {
      findAllActiveOrders: jest.fn(),
      findOrderById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getModelToken(Order),
          useValue: mockOrderModel,
        },
        {
          provide: getModelToken(OrderItem),
          useValue: mockOrderItemModel,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
        {
          provide: OrderShardingService,
          useValue: mockOrderSharding,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    orderModel = module.get(getModelToken(Order));
    orderItemModel = module.get(getModelToken(OrderItem));
    cacheManager = module.get(CACHE_MANAGER);
    orderSharding = module.get(OrderShardingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return orders from cache if available', async () => {
      const cachedOrders = [mockOrder];
      cacheManager.get.mockResolvedValue(cachedOrders);

      const result = await service.findAll();

      expect(cacheManager.get).toHaveBeenCalledWith('orders:all');
      expect(result).toEqual(cachedOrders);
      expect(orderModel.findAll).not.toHaveBeenCalled();
    });

    it('should fetch from database and cache if not in cache', async () => {
      cacheManager.get.mockResolvedValue(null);
      orderSharding.findAllActiveOrders.mockResolvedValue([mockOrder]);

      const result = await service.findAll();

      expect(cacheManager.get).toHaveBeenCalledWith('orders:all');
      expect(orderSharding.findAllActiveOrders).toHaveBeenCalled();
      expect(cacheManager.set).toHaveBeenCalledWith('orders:all', result, 30000);
      expect(result).toHaveLength(1);
    });
  });

  describe('findOne', () => {
    it('should return order if found', async () => {
      orderSharding.findOrderById.mockResolvedValue(mockOrder);

      const result = await service.findOne(1);

      expect(orderSharding.findOrderById).toHaveBeenCalledWith(1);
      expect(result.id).toBe(1);
      expect(result.clientName).toBe('Ana López');
    });

    it('should throw NotFoundException if order not found', async () => {
      orderSharding.findOrderById.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow('Order with ID 999 not found');
    });
  });

  describe('create', () => {
    it('should create order with items and calculate total amount', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
      };
      orderModel.sequelize.transaction.mockResolvedValue(mockTransaction);
      orderModel.create.mockResolvedValue(mockOrder);
      orderItemModel.create.mockResolvedValue(mockOrder.items[0]);
      orderModel.findByPk.mockResolvedValue(mockOrder);

      const result = await service.create(mockCreateOrderDto);

      expect(orderModel.create).toHaveBeenCalledWith(
        {
          clientName: 'Ana López',
          status: OrderStatus.INITIATED,
          totalAmount: 110,
        },
        { transaction: mockTransaction },
      );
      expect(orderItemModel.create).toHaveBeenCalledTimes(2);
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(cacheManager.del).toHaveBeenCalledWith('orders:all');
      expect(result.totalAmount).toBe(110);
    });
  });

  describe('advanceStatus', () => {
    it('should advance status from initiated to sent', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
      };
      const mockOrderWithUpdate = { ...mockOrder, update: jest.fn() };
      const orderWithSentStatus = { ...mockOrder, status: OrderStatus.SENT };
      
      orderModel.findByPk.mockResolvedValueOnce(mockOrderWithUpdate).mockResolvedValueOnce(orderWithSentStatus);
      orderModel.sequelize.transaction.mockResolvedValue(mockTransaction);

      const result = await service.advanceStatus(1);

      expect(mockOrderWithUpdate.update).toHaveBeenCalledWith(
        { status: OrderStatus.SENT },
        { transaction: mockTransaction },
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(cacheManager.del).toHaveBeenCalledWith('orders:all');
      expect(result.status).toBe(OrderStatus.SENT);
    });

    it('should delete order when advancing to delivered', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
      };
      const sentOrder = { ...mockOrder, status: OrderStatus.SENT };
      
      orderModel.findByPk.mockResolvedValue(sentOrder);
      orderModel.sequelize.transaction.mockResolvedValue(mockTransaction);

      const result = await service.advanceStatus(1);

      expect(orderItemModel.destroy).toHaveBeenCalledWith({
        where: { orderId: 1 },
        transaction: mockTransaction,
      });
      expect(orderModel.destroy).toHaveBeenCalledWith({
        where: { id: 1 },
        transaction: mockTransaction,
      });
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(cacheManager.del).toHaveBeenCalledWith('orders:all');
      expect(result.status).toBe(OrderStatus.SENT);
    });

    it('should throw BadRequestException for invalid status advancement', async () => {
      const deliveredOrder = { ...mockOrder, status: OrderStatus.DELIVERED };
      orderModel.findByPk.mockResolvedValue(deliveredOrder);

      await expect(service.advanceStatus(1)).rejects.toThrow(
        'Cannot advance order status from delivered. Order is already delivered or in invalid state.',
      );
    });
  });
});
