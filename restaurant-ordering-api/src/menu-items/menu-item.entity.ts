import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Category } from '../categories/category.entity';
import { decimal } from '../common/utils/decimal.transformer';
import { OrderItem } from '../orders/order-item.entity';
import { MenuItemIngredient } from './menu-item-ingredient.entity';

@Entity('menu_item')
export class MenuItem {
  @PrimaryGeneratedColumn({ name: 'menu_item_id' })
  menuItemId: number;

  @Column({ name: 'category_id' })
  categoryId: number;

  @Column({ name: 'item_name', length: 100, unique: true })
  itemName: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimal })
  price: number;

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean;

  /** Many menu items belong to one category. */
  @ManyToOne(() => Category, (category) => category.menuItems, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @OneToMany(() => MenuItemIngredient, (mii) => mii.menuItem)
  recipe: MenuItemIngredient[];

  @OneToMany(() => OrderItem, (oi) => oi.menuItem)
  orderItems: OrderItem[];
}
