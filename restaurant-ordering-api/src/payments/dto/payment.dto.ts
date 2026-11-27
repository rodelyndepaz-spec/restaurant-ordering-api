import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaymentMethod } from '../../common/enums/order.enum';

export class CreatePaymentDto {
  @IsInt()
  @IsPositive()
  orderId: number;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(99_999_999)
  amountPaid: number;

  @ValidateIf((p: CreatePaymentDto) => p.paymentMethod !== PaymentMethod.CASH || p.referenceNo != null)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  referenceNo?: string;
}

export class PaymentQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;
}
