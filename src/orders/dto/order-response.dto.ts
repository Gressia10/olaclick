import { OrderStatus } from '../entities/order.entity';

export class OrderItemResponseDto {
  id: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export class OrderResponseDto {
  id: number;
  clientName: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItemResponseDto[];
}

