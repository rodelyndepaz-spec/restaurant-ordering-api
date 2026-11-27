import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Not, Repository } from 'typeorm';
import { Category } from '../categories/category.entity';
import { paginated, skip } from '../common/utils/paginate';
import { Ingredient } from '../ingredients/ingredient.entity';
import { OrderItem } from '../orders/order-item.entity';
import {
  CreateMenuItemDto,
  MenuItemQueryDto,
  ReplaceMenuItemDto,
  UpdateMenuItemDto,
} from './dto/menu-item.dto';
import { AddRecipeIngredientDto, UpdateRecipeIngredientDto } from './dto/recipe.dto';
import { MenuItemIngredient } from './menu-item-ingredient.entity';
import { MenuItem } from './menu-item.entity';

@Injectable()
export class MenuItemsService {
  constructor(
    @InjectRepository(MenuItem) private readonly repo: Repository<MenuItem>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Ingredient) private readonly ingredients: Repository<Ingredient>,
    @InjectRepository(MenuItemIngredient)
    private readonly recipes: Repository<MenuItemIngredient>,
    @InjectRepository(OrderItem) private readonly orderItems: Repository<OrderItem>,
  ) {}


  async findAll({ page, limit, categoryId, isAvailable }: MenuItemQueryDto) {
    const where: FindOptionsWhere<MenuItem> = {};
    if (categoryId !== undefined) where.categoryId = categoryId;
    if (isAvailable !== undefined) where.isAvailable = isAvailable;
    const [data, total] = await this.repo.findAndCount({
      where,
      order: { menuItemId: 'ASC' },
      skip: skip(page, limit),
      take: limit,
    });
    return paginated(data, total, page, limit);
  }

  async findOne(menuItemId: number) {
    const item = await this.repo.findOne({
      where: { menuItemId },
      relations: { category: true },
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  async create(dto: CreateMenuItemDto) {
    await this.assertCategoryExists(dto.categoryId);
    await this.assertNameFree(dto.itemName);
    const saved = await this.repo.save(
      this.repo.create({ ...dto, isAvailable: dto.isAvailable ?? true }),
    );
    return this.findOne(saved.menuItemId);
  }

  async replace(menuItemId: number, dto: ReplaceMenuItemDto) {
    await this.findOne(menuItemId);
    await this.assertCategoryExists(dto.categoryId);
    await this.assertNameFree(dto.itemName, menuItemId);
    await this.repo.update(menuItemId, dto);
    return this.findOne(menuItemId);
  }

  async update(menuItemId: number, dto: UpdateMenuItemDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }
    await this.findOne(menuItemId);
    if (dto.categoryId !== undefined) await this.assertCategoryExists(dto.categoryId);
    if (dto.itemName !== undefined) await this.assertNameFree(dto.itemName, menuItemId);
    await this.repo.update(menuItemId, dto);
    return this.findOne(menuItemId);
  }

  async remove(menuItemId: number) {
    await this.findOne(menuItemId);
    const used = await this.orderItems.count({ where: { menuItemId } });
    if (used > 0) {
      throw new ConflictException(
        'Menu item appears in existing orders. Set isAvailable to false instead.',
      );
    }
    await this.repo.delete(menuItemId); 
  }


  async getRecipe(menuItemId: number) {
    const item = await this.findOne(menuItemId);
    const data = await this.recipes.find({
      where: { menuItemId },
      relations: { ingredient: true },
      order: { menuItemIngredientId: 'ASC' },
    });
    return {
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      ingredients: data.map((r) => ({
        menuItemIngredientId: r.menuItemIngredientId,
        ingredientId: r.ingredientId,
        ingredientName: r.ingredient.ingredientName,
        unit: r.ingredient.unit,
        quantityUsed: r.quantityUsed,
      })),
    };
  }

  async addRecipeIngredient(menuItemId: number, dto: AddRecipeIngredientDto) {
    await this.findOne(menuItemId);
    if (!(await this.ingredients.exists({ where: { ingredientId: dto.ingredientId } }))) {
      throw new NotFoundException('Ingredient not found');
    }
    const existing = await this.recipes.exists({
      where: { menuItemId, ingredientId: dto.ingredientId },
    });
    if (existing) {
      throw new ConflictException('Ingredient is already in this recipe. Use PATCH to change it.');
    }
    return this.recipes.save(this.recipes.create({ menuItemId, ...dto }));
  }

  async updateRecipeIngredient(
    menuItemId: number,
    ingredientId: number,
    dto: UpdateRecipeIngredientDto,
  ) {
    const row = await this.findRecipeRow(menuItemId, ingredientId);
    row.quantityUsed = dto.quantityUsed;
    return this.recipes.save(row);
  }

  async removeRecipeIngredient(menuItemId: number, ingredientId: number) {
    const row = await this.findRecipeRow(menuItemId, ingredientId);
    await this.recipes.delete(row.menuItemIngredientId);
  }


  private async findRecipeRow(menuItemId: number, ingredientId: number) {
    await this.findOne(menuItemId);
    const row = await this.recipes.findOne({ where: { menuItemId, ingredientId } });
    if (!row) throw new NotFoundException('Ingredient is not part of this recipe');
    return row;
  }

  private async assertCategoryExists(categoryId: number) {
    if (!(await this.categories.exists({ where: { categoryId } }))) {
      throw new UnprocessableEntityException(`Category ${categoryId} does not exist`);
    }
  }

  private async assertNameFree(itemName: string, exceptId?: number) {
    const where = exceptId ? { itemName, menuItemId: Not(exceptId) } : { itemName };
    if (await this.repo.exists({ where })) {
      throw new ConflictException('A menu item with this name already exists');
    }
  }
}
