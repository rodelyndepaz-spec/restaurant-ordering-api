import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PaymentMethod } from '../common/enums/order.enum';
import { decimal } from '../common/utils/decimal.transformer';
import { CustomerOrder } from '../orders/customer-order.entity';
import { StaffUser } from '../staff-users/staff-user.entity';

@Entity('payment')
export class Payment {
  @PrimaryGeneratedColumn({ name: 'payment_id' })
  paymentId: number;

  @Column({ name: 'order_id', unique: true })
  orderId: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'payment_method', type: 'enum', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'amount_paid',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimal,
  })
  amountPaid: number;

  @CreateDateColumn({ name: 'payment_date' })
  paymentDate: Date;

  @Column({ name: 'reference_no', type: 'varchar', length: 50, nullable: true })
  referenceNo: string | null;

  @OneToOne(() => CustomerOrder, (o) => o.payment, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'order_id' })
  order: CustomerOrder;

  @ManyToOne(() => StaffUser, (u) => u.payments, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: StaffUser;
}
