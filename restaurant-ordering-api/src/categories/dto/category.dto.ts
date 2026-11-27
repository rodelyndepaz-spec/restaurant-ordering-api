import { PartialType } from '@nestjs/mapped-types';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  categoryName: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class ReplaceCategoryDto extends CreateCategoryDto {}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
