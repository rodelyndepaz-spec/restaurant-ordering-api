import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  Max,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { OrderStatus, OrderType } from '../../common/enums/order.enum';

export class OrderLineDto {
  @IsInt()
  @IsPositive()
  menuItemId: number;

  @IsInt()
  @IsPositive()
  @Max(100)
  quantity: number;
}

export class CreateOrderDto {
  @IsEnum(OrderType)
  orderType: OrderType;

  @ValidateIf((o: CreateOrderDto) => o.orderType === OrderType.DINE_IN || o.tableNumber != null)
  @IsInt()
  @IsPositive()
  @Max(999)
  tableNumber?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items: OrderLineDto[];
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  orderStatus: OrderStatus;
}

export class OrderQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  orderStatus?: OrderStatus;

  @IsOptional()
  @IsEnum(OrderType)
  orderType?: OrderType;
}

export class AddOrderItemDto extends OrderLineDto {}

export class UpdateOrderItemDto {
  @IsInt()
  @IsPositive()
  @Max(100)
  quantity: number;
}
