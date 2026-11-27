import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginated, skip } from '../common/utils/paginate';
import { MenuItemIngredient } from '../menu-items/menu-item-ingredient.entity';
import {
  CreateIngredientDto,
  IngredientQueryDto,
  UpdateIngredientDto,
} from './dto/ingredient.dto';
import { Ingredient } from './ingredient.entity';

@Injectable()
export class IngredientsService {
  constructor(
    @InjectRepository(Ingredient) private readonly repo: Repository<Ingredient>,
    @InjectRepository(MenuItemIngredient)
    private readonly recipes: Repository<MenuItemIngredient>,
  ) {}

  async findAll({ page, limit, lowStock }: IngredientQueryDto) {
    const qb = this.repo.createQueryBuilder('i').orderBy('i.ingredientId', 'ASC');
    if (lowStock) qb.where('i.stock_quantity <= i.reorder_level');
    const [data, total] = await qb.skip(skip(page, limit)).take(limit).getManyAndCount();
    return paginated(data, total, page, limit);
  }

  async findOne(ingredientId: number) {
    const ingredient = await this.repo.findOne({ where: { ingredientId } });
    if (!ingredient) throw new NotFoundException('Ingredient not found');
    return ingredient;
  }

  async create(dto: CreateIngredientDto) {
    if (await this.repo.exists({ where: { ingredientName: dto.ingredientName } })) {
      throw new ConflictException('Ingredient already exists');
    }
    return this.repo.save(this.repo.create(dto));
  }

  async update(ingredientId: number, dto: UpdateIngredientDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }
    await this.findOne(ingredientId);
    await this.repo.update(ingredientId, dto);
    return this.findOne(ingredientId);
  }

  async remove(ingredientId: number) {
    await this.findOne(ingredientId);
    const used = await this.recipes.count({ where: { ingredientId } });
    if (used > 0) {
      throw new ConflictException(
        `Ingredient is used in ${used} recipe(s). Remove it from those recipes first.`,
      );
    }
    await this.repo.delete(ingredientId);
  }
}
