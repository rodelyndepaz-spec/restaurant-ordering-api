import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, In, Repository } from 'typeorm';
import { OrderStatus } from '../common/enums/order.enum';
import { paginated, skip } from '../common/utils/paginate';
import { Ingredient } from '../ingredients/ingredient.entity';
import { MenuItemIngredient } from '../menu-items/menu-item-ingredient.entity';
import { MenuItem } from '../menu-items/menu-item.entity';
import { CustomerOrder } from './customer-order.entity';
import {
  AddOrderItemDto,
  CreateOrderDto,
  OrderQueryDto,
  UpdateOrderItemDto,
} from './dto/order.dto';
import { OrderItem } from './order-item.entity';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  [OrderStatus.PENDING]: OrderStatus.PREPARING,
  [OrderStatus.PREPARING]: OrderStatus.SERVED,
};

const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(CustomerOrder) private readonly repo: Repository<CustomerOrder>,
    @InjectRepository(OrderItem) private readonly items: Repository<OrderItem>,
  ) {}


  async findAll({ page, limit, orderStatus, orderType }: OrderQueryDto) {
    const where: FindOptionsWhere<CustomerOrder> = {};
    if (orderStatus) where.orderStatus = orderStatus;
    if (orderType) where.orderType = orderType;
    const [data, total] = await this.repo.findAndCount({
      where,
      order: { orderId: 'DESC' },
      skip: skip(page, limit),
      take: limit,
    });
    return paginated(data, total, page, limit);
  }

  async findOne(orderId: number, manager: EntityManager = this.repo.manager) {
    const order = await manager.findOne(CustomerOrder, {
      where: { orderId },
      relations: { items: { menuItem: true }, user: true, payment: true },
      order: { items: { orderItemId: 'ASC' } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return {
      orderId: order.orderId,
      userId: order.userId,
      takenBy: order.user?.fullName,
      tableNumber: order.tableNumber,
      orderType: order.orderType,
      orderStatus: order.orderStatus,
      orderDate: order.orderDate,
      totalAmount: order.totalAmount,
      items: order.items.map((i) => ({
        orderItemId: i.orderItemId,
        menuItemId: i.menuItemId,
        itemName: i.menuItem?.itemName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subTotal: i.subTotal,
      })),
      payment: order.payment ?? null,
    };
  }

  async create(dto: CreateOrderDto, userId: number) {
    const lines = new Map<number, number>();
    for (const l of dto.items) lines.set(l.menuItemId, (lines.get(l.menuItemId) ?? 0) + l.quantity);

    return this.dataSource.transaction(async (m) => {
      const menuItems = await m.find(MenuItem, { where: { menuItemId: In([...lines.keys()]) } });
      const byId = new Map(menuItems.map((mi) => [mi.menuItemId, mi]));

      const orderItems: OrderItem[] = [];
      for (const [menuItemId, quantity] of lines) {
        const mi = byId.get(menuItemId);
        if (!mi) throw new UnprocessableEntityException(`Menu item ${menuItemId} does not exist`);
        if (!mi.isAvailable) {
          throw new UnprocessableEntityException(`"${mi.itemName}" is currently unavailable`);
        }
        orderItems.push(
          m.create(OrderItem, {
            menuItemId,
            quantity,
            unitPrice: mi.price,
            subTotal: round2(mi.price * quantity),
          }),
        );
      }

      const order = await m.save(
        m.create(CustomerOrder, {
          userId,
          orderType: dto.orderType,
          tableNumber: dto.tableNumber ?? null,
          orderStatus: OrderStatus.PENDING,
          totalAmount: round2(orderItems.reduce((s, i) => s + i.subTotal, 0)),
          items: orderItems,
        }),
      );
      return this.findOne(order.orderId, m);
    });
  }

  async updateStatus(orderId: number, status: OrderStatus) {
    return this.dataSource.transaction(async (m) => {
      const order = await m.findOne(CustomerOrder, {
        where: { orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Order not found');

      if (status === OrderStatus.PAID) {
        throw new BadRequestException('Orders are marked Paid by recording a payment (POST /payments)');
      }
      if (NEXT_STATUS[order.orderStatus] !== status) {
        throw new BadRequestException(
          `Cannot change status from ${order.orderStatus} to ${status}`,
        );
      }

      if (status === OrderStatus.PREPARING) {
        const items = await m.find(OrderItem, { where: { orderId } });
        if (items.length === 0) throw new BadRequestException('Order has no items');
        await this.deductStock(m, items);
      }

      await m.update(CustomerOrder, orderId, { orderStatus: status });
      return this.findOne(orderId, m);
    });
  }

  async remove(orderId: number) {
    const order = await this.repo.findOne({ where: { orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.orderStatus === OrderStatus.PAID) {
      throw new ConflictException('Paid orders cannot be cancelled');
    }
    await this.repo.delete(orderId);
  }


  async getItems(orderId: number) {
    const order = await this.findOne(orderId);
    return { orderId, totalAmount: order.totalAmount, items: order.items };
  }

  async addItem(orderId: number, dto: AddOrderItemDto) {
    return this.dataSource.transaction(async (m) => {
      await this.getEditableOrder(m, orderId);
      const mi = await m.findOne(MenuItem, { where: { menuItemId: dto.menuItemId } });
      if (!mi) throw new NotFoundException('Menu item not found');
      if (!mi.isAvailable) {
        throw new UnprocessableEntityException(`"${mi.itemName}" is currently unavailable`);
      }
      if (await m.exists(OrderItem, { where: { orderId, menuItemId: dto.menuItemId } })) {
        throw new ConflictException('Item is already in this order. Use PATCH to change the quantity.');
      }
      const saved = await m.save(
        m.create(OrderItem, {
          orderId,
          menuItemId: mi.menuItemId,
          quantity: dto.quantity,
          unitPrice: mi.price,
          subTotal: round2(mi.price * dto.quantity),
        }),
      );
      await this.recalculateTotal(m, orderId);
      return saved;
    });
  }

  async updateItem(orderId: number, orderItemId: number, dto: UpdateOrderItemDto) {
    return this.dataSource.transaction(async (m) => {
      await this.getEditableOrder(m, orderId);
      const item = await this.getItem(m, orderId, orderItemId);
      item.quantity = dto.quantity;
      item.subTotal = round2(item.unitPrice * dto.quantity);
      const saved = await m.save(item);
      await this.recalculateTotal(m, orderId);
      return saved;
    });
  }

  async removeItem(orderId: number, orderItemId: number) {
    await this.dataSource.transaction(async (m) => {
      await this.getEditableOrder(m, orderId);
      const item = await this.getItem(m, orderId, orderItemId);
      await m.delete(OrderItem, item.orderItemId);
      await this.recalculateTotal(m, orderId);
    });
  }


  private async getEditableOrder(m: EntityManager, orderId: number) {
    const order = await m.findOne(CustomerOrder, {
      where: { orderId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.orderStatus !== OrderStatus.PENDING) {
      throw new ConflictException(
        `Items can only be changed while the order is Pending (current: ${order.orderStatus})`,
      );
    }
    return order;
  }

  private async getItem(m: EntityManager, orderId: number, orderItemId: number) {
    const item = await m.findOne(OrderItem, { where: { orderId, orderItemId } });
    if (!item) throw new NotFoundException('Order item not found in this order');
    return item;
  }

  private async recalculateTotal(m: EntityManager, orderId: number) {
    const raw = await m
      .createQueryBuilder(OrderItem, 'oi')
      .select('COALESCE(SUM(oi.sub_total), 0)', 'total')
      .where('oi.order_id = :orderId', { orderId })
      .getRawOne<{ total: string }>();
    await m.update(CustomerOrder, orderId, { totalAmount: round2(Number(raw?.total ?? 0)) });
  }

  private async deductStock(m: EntityManager, items: OrderItem[]) {
    const recipes = await m.find(MenuItemIngredient, {
      where: { menuItemId: In(items.map((i) => i.menuItemId)) },
    });
    const needed = new Map<number, number>();
    for (const item of items) {
      for (const r of recipes.filter((x) => x.menuItemId === item.menuItemId)) {
        needed.set(r.ingredientId, (needed.get(r.ingredientId) ?? 0) + r.quantityUsed * item.quantity);
      }
    }
    if (needed.size === 0) return;

    const ingredients = await m.find(Ingredient, {
      where: { ingredientId: In([...needed.keys()]) },
      lock: { mode: 'pessimistic_write' },
    });
    const short = ingredients.filter((i) => i.stockQuantity < round2(needed.get(i.ingredientId)!));
    if (short.length > 0) {
      throw new ConflictException(
        `Not enough stock: ${short
          .map((i) => `${i.ingredientName} (need ${round2(needed.get(i.ingredientId)!)} ${i.unit}, have ${i.stockQuantity})`)
          .join('; ')}`,
      );
    }
    for (const ing of ingredients) {
      await m.update(Ingredient, ing.ingredientId, {
        stockQuantity: round2(ing.stockQuantity - needed.get(ing.ingredientId)!),
      });
    }
  }
}
