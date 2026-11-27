import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CreatePaymentDto, PaymentQueryDto } from './dto/payment.dto';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Roles(Role.CASHIER)
  @Post()
  create(@Body() dto: CreatePaymentDto, @CurrentUser() user: JwtPayload) {
    return this.service.create(dto, user.sub);
  }

  @Roles(Role.CASHIER, Role.MANAGER)
  @Get()
  findAll(@Query() query: PaymentQueryDto, @CurrentUser() user: JwtPayload) {
    return this.service.findAll(query, user);
  }

  @Roles(Role.CASHIER, Role.MANAGER)
  @Get(':paymentId')
  findOne(@Param('paymentId', ParseIntPipe) paymentId: number) {
    return this.service.findOne(paymentId);
  }
}
