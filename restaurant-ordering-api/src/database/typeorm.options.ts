import 'dotenv/config';
import { DataSourceOptions } from 'typeorm';
import { Category } from '../categories/category.entity';
import { Ingredient } from '../ingredients/ingredient.entity';
import { MenuItemIngredient } from '../menu-items/menu-item-ingredient.entity';
import { MenuItem } from '../menu-items/menu-item.entity';
import { CustomerOrder } from '../orders/customer-order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Payment } from '../payments/payment.entity';
import { StaffUser } from '../staff-users/staff-user.entity';

export const entities = [
  StaffUser,
  Category,
  MenuItem,
  Ingredient,
  MenuItemIngredient,
  CustomerOrder,
  OrderItem,
  Payment,
];

/** Shared by the Nest app and the seed script. */
export const typeOrmOptions = (): DataSourceOptions => ({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'restaurant_db',
  entities,
  synchronize: (process.env.DB_SYNC ?? 'true') === 'true',
  timezone: 'Z',
  charset: 'utf8mb4',
});
