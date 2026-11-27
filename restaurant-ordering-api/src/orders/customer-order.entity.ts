import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderStatus, OrderType } from '../common/enums/order.enum';
import { decimal } from '../common/utils/decimal.transformer';
import { Payment } from '../payments/payment.entity';
import { StaffUser } from '../staff-users/staff-user.entity';
import { OrderItem } from './order-item.entity';

@Entity('customer_order')
export class CustomerOrder {
  @PrimaryGeneratedColumn({ name: 'order_id' })
  orderId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'table_number', type: 'int', nullable: true })
  tableNumber: number | null;

  @Column({ name: 'order_type', type: 'enum', enum: OrderType })
  orderType: OrderType;

  @Column({
    name: 'order_status',
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  orderStatus: OrderStatus;

  @CreateDateColumn({ name: 'order_date' })
  orderDate: Date;

  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimal,
  })
  totalAmount: number;

  @ManyToOne(() => StaffUser, (u) => u.orders, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: StaffUser;

  @OneToMany(() => OrderItem, (oi) => oi.order, { cascade: ['insert'] })
  items: OrderItem[];

  @OneToOne(() => Payment, (p) => p.order)
  payment: Payment;
}
