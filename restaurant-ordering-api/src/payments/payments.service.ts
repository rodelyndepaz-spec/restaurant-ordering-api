import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { JwtPayload } from '../common/decorators/current-user.decorator';
import { OrderStatus } from '../common/enums/order.enum';
import { Role } from '../common/enums/role.enum';
import { paginated, skip } from '../common/utils/paginate';
import { CustomerOrder } from '../orders/customer-order.entity';
import { CreatePaymentDto, PaymentQueryDto } from './dto/payment.dto';
import { Payment } from './payment.entity';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
  ) {}

  async findAll({ page, limit, from, to }: PaymentQueryDto, user: JwtPayload) {
    const qb = this.repo.createQueryBuilder('p').orderBy('p.paymentId', 'DESC');

    if (from || to) {
      if (user.role !== Role.MANAGER && user.role !== Role.ADMIN) {
        throw new ForbiddenException('Only a Manager can filter payments by date range');
      }
      if (from && to && from > to) {
        throw new BadRequestException('"from" must be on or before "to"');
      }
      if (from) qb.andWhere('p.payment_date >= :from', { from: `${from.slice(0, 10)} 00:00:00` });
      if (to) qb.andWhere('p.payment_date <= :to', { to: `${to.slice(0, 10)} 23:59:59` });
    }

    const [data, total] = await qb.skip(skip(page, limit)).take(limit).getManyAndCount();
    const result = paginated(data, total, page, limit);
    if (from || to) {
      return { ...result, totalSales: await this.sumRange(from, to) };
    }
    return result;
  }

  async findOne(paymentId: number) {
    const payment = await this.repo.findOne({
      where: { paymentId },
      relations: { order: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async create(dto: CreatePaymentDto, cashierId: number) {
    return this.dataSource.transaction(async (m) => {
      const order = await m.findOne(CustomerOrder, {
        where: { orderId: dto.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.orderStatus === OrderStatus.PAID ||
          (await m.exists(Payment, { where: { orderId: dto.orderId } }))) {
        throw new ConflictException('Order has already been paid');
      }
      if (order.totalAmount <= 0) throw new BadRequestException('Order has no items to pay for');
      if (dto.amountPaid < order.totalAmount) {
        throw new BadRequestException(
          `Amount paid (${dto.amountPaid}) is less than the order total (${order.totalAmount})`,
        );
      }

      const payment = await m.save(
        m.create(Payment, {
          orderId: dto.orderId,
          userId: cashierId,
          paymentMethod: dto.paymentMethod,
          amountPaid: dto.amountPaid,
          referenceNo: dto.referenceNo ?? null,
        }),
      );
      await m.update(CustomerOrder, order.orderId, { orderStatus: OrderStatus.PAID });

      return {
        ...payment,
        orderTotal: order.totalAmount,
        change: Math.round((dto.amountPaid - order.totalAmount) * 100) / 100,
      };
    });
  }

  private async sumRange(from?: string, to?: string) {
    const qb = this.repo.createQueryBuilder('p').select('COALESCE(SUM(o.total_amount), 0)', 'sum')
      .innerJoin('p.order', 'o');
    if (from) qb.andWhere('p.payment_date >= :from', { from: `${from.slice(0, 10)} 00:00:00` });
    if (to) qb.andWhere('p.payment_date <= :to', { to: `${to.slice(0, 10)} 23:59:59` });
    const raw = await qb.getRawOne<{ sum: string }>();
    return Number(raw?.sum ?? 0);
  }
}
