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
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import {
  AddOrderItemDto,
  CreateOrderDto,
  OrderQueryDto,
  UpdateOrderItemDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

const FLOOR_STAFF = [Role.WAITER, Role.KITCHEN, Role.CASHIER, Role.MANAGER];

@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Roles(...FLOOR_STAFF)
  @Get()
  findAll(@Query() query: OrderQueryDto) {
    return this.service.findAll(query);
  }

  @Roles(...FLOOR_STAFF)
  @Get(':orderId')
  findOne(@Param('orderId', ParseIntPipe) orderId: number) {
    return this.service.findOne(orderId);
  }

  @Roles(Role.WAITER)
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: JwtPayload) {
    return this.service.create(dto, user.sub);
  }

  @Roles(Role.WAITER, Role.KITCHEN)
  @Patch(':orderId')
  updateStatus(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.service.updateStatus(orderId, dto.orderStatus);
  }

  @Roles(Role.MANAGER)
  @Delete(':orderId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('orderId', ParseIntPipe) orderId: number) {
    return this.service.remove(orderId);
  }


  @Roles(...FLOOR_STAFF)
  @Get(':orderId/items')
  getItems(@Param('orderId', ParseIntPipe) orderId: number) {
    return this.service.getItems(orderId);
  }

  @Roles(Role.WAITER)
  @Post(':orderId/items')
  addItem(@Param('orderId', ParseIntPipe) orderId: number, @Body() dto: AddOrderItemDto) {
    return this.service.addItem(orderId, dto);
  }

  @Roles(Role.WAITER)
  @Patch(':orderId/items/:orderItemId')
  updateItem(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Param('orderItemId', ParseIntPipe) orderItemId: number,
    @Body() dto: UpdateOrderItemDto,
  ) {
    return this.service.updateItem(orderId, orderItemId, dto);
  }

  @Roles(Role.CASHIER)
  @Delete(':orderId/items/:orderItemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Param('orderItemId', ParseIntPipe) orderItemId: number,
  ) {
    return this.service.removeItem(orderId, orderItemId);
  }
}
