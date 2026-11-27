import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity';
import { Ingredient } from '../ingredients/ingredient.entity';
import { OrderItem } from '../orders/order-item.entity';
import { MenuItemIngredient } from './menu-item-ingredient.entity';
import { MenuItem } from './menu-item.entity';
import { MenuItemsController } from './menu-items.controller';
import { MenuItemsService } from './menu-items.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MenuItem, MenuItemIngredient, Category, Ingredient, OrderItem]),
  ],
  controllers: [MenuItemsController],
  providers: [MenuItemsService],
})
export class MenuItemsModule {}
