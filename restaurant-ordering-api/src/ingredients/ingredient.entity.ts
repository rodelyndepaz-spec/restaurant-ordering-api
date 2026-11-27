import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from '../common/utils/decimal.transformer';
import { MenuItemIngredient } from '../menu-items/menu-item-ingredient.entity';

@Entity('ingredient')
export class Ingredient {
  @PrimaryGeneratedColumn({ name: 'ingredient_id' })
  ingredientId: number;

  @Column({ name: 'ingredient_name', length: 100, unique: true })
  ingredientName: string;

  @Column({ length: 20 })
  unit: string;

  @Column({
    name: 'stock_quantity',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimal,
  })
  stockQuantity: number;

  @Column({
    name: 'reorder_level',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimal,
  })
  reorderLevel: number;

  @OneToMany(() => MenuItemIngredient, (mii) => mii.ingredient)
  usedIn: MenuItemIngredient[];
}
