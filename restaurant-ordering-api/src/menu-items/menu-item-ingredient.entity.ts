import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { decimal } from '../common/utils/decimal.transformer';
import { Ingredient } from '../ingredients/ingredient.entity';
import { MenuItem } from './menu-item.entity';

@Entity('menu_item_ingredient')
@Unique('uq_menu_item_ingredient', ['menuItemId', 'ingredientId'])
export class MenuItemIngredient {
  @PrimaryGeneratedColumn({ name: 'menu_item_ingredient_id' })
  menuItemIngredientId: number;

  @Column({ name: 'menu_item_id' })
  menuItemId: number;

  @Column({ name: 'ingredient_id' })
  ingredientId: number;

  @Column({
    name: 'quantity_used',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimal,
  })
  quantityUsed: number;

  @ManyToOne(() => MenuItem, (m) => m.recipe, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;

  @ManyToOne(() => Ingredient, (i) => i.usedIn, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;
}
