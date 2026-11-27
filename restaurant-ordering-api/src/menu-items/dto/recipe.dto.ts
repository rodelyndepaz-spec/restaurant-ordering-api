import { IsInt, IsNumber, IsPositive, Max } from 'class-validator';

export class AddRecipeIngredientDto {
  @IsInt()
  @IsPositive()
  ingredientId: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(99_999_999)
  quantityUsed: number;
}

export class UpdateRecipeIngredientDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(99_999_999)
  quantityUsed: number;
}
