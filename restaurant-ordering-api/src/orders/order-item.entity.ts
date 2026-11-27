import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimal } from '../common/utils/decimal.transformer';
import { MenuItem } from '../menu-items/menu-item.entity';
import { CustomerOrder } from './customer-order.entity';

@Entity('order_item')
export class OrderItem {
  @PrimaryGeneratedColumn({ name: 'order_item_id' })
  orderItemId: number;

  @Column({ name: 'order_id' })
  orderId: number;

  @Column({ name: 'menu_item_id' })
  menuItemId: number;

  @Column({ type: 'int' })
  quantity: number;

  @Column({
    name: 'unit_price',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimal,
  })
  unitPrice: number;

  @Column({
    name: 'sub_total',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimal,
  })
  subTotal: number;

  @ManyToOne(() => CustomerOrder, (o) => o.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: CustomerOrder;

  @ManyToOne(() => MenuItem, (m) => m.orderItems, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;
}
