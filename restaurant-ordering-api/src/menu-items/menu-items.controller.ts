import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import {
  CreateMenuItemDto,
  MenuItemQueryDto,
  ReplaceMenuItemDto,
  UpdateMenuItemDto,
} from './dto/menu-item.dto';
import { AddRecipeIngredientDto, UpdateRecipeIngredientDto } from './dto/recipe.dto';
import { MenuItemsService } from './menu-items.service';

@Controller('menu-items')
export class MenuItemsController {
  constructor(private readonly service: MenuItemsService) {}

  @Public()
  @Get()
  findAll(@Query() query: MenuItemQueryDto) {
    return this.service.findAll(query);
  }

  @Public()
  @Get(':menuItemId')
  findOne(@Param('menuItemId', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Roles(Role.MANAGER)
  @Post()
  create(@Body() dto: CreateMenuItemDto) {
    return this.service.create(dto);
  }

  @Roles(Role.MANAGER)
  @Put(':menuItemId')
  replace(@Param('menuItemId', ParseIntPipe) id: number, @Body() dto: ReplaceMenuItemDto) {
    return this.service.replace(id, dto);
  }

  @Roles(Role.MANAGER)
  @Patch(':menuItemId')
  update(@Param('menuItemId', ParseIntPipe) id: number, @Body() dto: UpdateMenuItemDto) {
    return this.service.update(id, dto);
  }

  @Roles(Role.MANAGER)
  @Delete(':menuItemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('menuItemId', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }


  @Roles(Role.MANAGER, Role.KITCHEN)
  @Get(':menuItemId/ingredients')
  getRecipe(@Param('menuItemId', ParseIntPipe) id: number) {
    return this.service.getRecipe(id);
  }

  @Roles(Role.MANAGER)
  @Post(':menuItemId/ingredients')
  addIngredient(
    @Param('menuItemId', ParseIntPipe) id: number,
    @Body() dto: AddRecipeIngredientDto,
  ) {
    return this.service.addRecipeIngredient(id, dto);
  }

  @Roles(Role.MANAGER)
  @Patch(':menuItemId/ingredients/:ingredientId')
  updateIngredient(
    @Param('menuItemId', ParseIntPipe) id: number,
    @Param('ingredientId', ParseIntPipe) ingredientId: number,
    @Body() dto: UpdateRecipeIngredientDto,
  ) {
    return this.service.updateRecipeIngredient(id, ingredientId, dto);
  }

  @Roles(Role.MANAGER)
  @Delete(':menuItemId/ingredients/:ingredientId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeIngredient(
    @Param('menuItemId', ParseIntPipe) id: number,
    @Param('ingredientId', ParseIntPipe) ingredientId: number,
  ) {
    return this.service.removeRecipeIngredient(id, ingredientId);
  }
}
