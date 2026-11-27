import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { Role } from '../common/enums/role.enum';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { UpdateStaffUserDto } from './dto/update-staff-user.dto';
import { StaffUsersService } from './staff-users.service';

@Controller('staff-users')
@Roles(Role.ADMIN)
export class StaffUsersController {
  constructor(private readonly service: StaffUsersService) {}

  @Get()
  findAll(@Query() query: PaginationQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':userId')
  findOne(@Param('userId', ParseIntPipe) userId: number) {
    return this.service.findOne(userId);
  }

  @Post()
  create(@Body() dto: CreateStaffUserDto) {
    return this.service.create(dto);
  }

  @Patch(':userId')
  update(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateStaffUserDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.service.update(userId, dto, user.sub);
  }
}
