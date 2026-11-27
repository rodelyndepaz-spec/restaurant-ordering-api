import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginated, skip } from '../common/utils/paginate';
import { MenuItem } from '../menu-items/menu-item.entity';
import { Category } from './category.entity';
import { CreateCategoryDto, ReplaceCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly repo: Repository<Category>,
    @InjectRepository(MenuItem) private readonly menuItems: Repository<MenuItem>,
  ) {}

  async findAll({ page, limit }: PaginationQueryDto) {
    const [data, total] = await this.repo.findAndCount({
      order: { categoryId: 'ASC' },
      skip: skip(page, limit),
      take: limit,
    });
    return paginated(data, total, page, limit);
  }

  async findOne(categoryId: number) {
    const category = await this.repo.findOne({ where: { categoryId } });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(dto: CreateCategoryDto) {
    await this.assertNameFree(dto.categoryName);
    return this.repo.save(
      this.repo.create({ categoryName: dto.categoryName, description: dto.description ?? null }),
    );
  }

  async replace(categoryId: number, dto: ReplaceCategoryDto) {
    await this.findOne(categoryId);
    await this.assertNameFree(dto.categoryName, categoryId);
    await this.repo.update(categoryId, {
      categoryName: dto.categoryName,
      description: dto.description ?? null,
    });
    return this.findOne(categoryId);
  }

  async remove(categoryId: number) {
    await this.findOne(categoryId);
    const inUse = await this.menuItems.count({ where: { categoryId } });
    if (inUse > 0) {
      throw new ConflictException(
        `Category still has ${inUse} menu item(s). Move or delete them first.`,
      );
    }
    await this.repo.delete(categoryId);
  }

  private async assertNameFree(categoryName: string, exceptId?: number) {
    const where = exceptId
      ? { categoryName, categoryId: Not(exceptId) }
      : { categoryName };
    if (await this.repo.exists({ where })) {
      throw new ConflictException('Category name already exists');
    }
  }
}
