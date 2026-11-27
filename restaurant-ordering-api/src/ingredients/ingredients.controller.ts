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
  Query,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import {
  CreateIngredientDto,
  IngredientQueryDto,
  UpdateIngredientDto,
} from './dto/ingredient.dto';
import { IngredientsService } from './ingredients.service';

@Controller('ingredients')
export class IngredientsController {
  constructor(private readonly service: IngredientsService) {}

  @Roles(Role.INVENTORY, Role.MANAGER)
  @Get()
  findAll(@Query() query: IngredientQueryDto) {
    return this.service.findAll(query);
  }

  @Roles(Role.INVENTORY, Role.MANAGER)
  @Get(':ingredientId')
  findOne(@Param('ingredientId', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Roles(Role.INVENTORY)
  @Post()
  create(@Body() dto: CreateIngredientDto) {
    return this.service.create(dto);
  }

  @Roles(Role.INVENTORY)
  @Patch(':ingredientId')
  update(@Param('ingredientId', ParseIntPipe) id: number, @Body() dto: UpdateIngredientDto) {
    return this.service.update(id, dto);
  }

  @Roles(Role.MANAGER)
  @Delete(':ingredientId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('ingredientId', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
