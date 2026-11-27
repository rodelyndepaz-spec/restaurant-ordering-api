import { Module } from '@nestjs/common';
import { StaffUsersModule } from '../staff-users/staff-users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [StaffUsersModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
