import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from '../common/decorators/current-user.decorator';
import { StaffUsersService } from '../staff-users/staff-users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly staffUsers: StaffUsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.staffUsers.findByUsernameWithPassword(dto.username);
    const invalid = new UnauthorizedException('Invalid username or password');
    if (!user) throw invalid;

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) throw invalid;
    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    const payload: JwtPayload = {
      sub: user.userId,
      username: user.username,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);
    const decoded = this.jwtService.decode(accessToken) as JwtPayload;

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresAt: new Date((decoded.exp ?? 0) * 1000).toISOString(),
      user: {
        userId: user.userId,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
      },
    };
  }

  profile(userId: number) {
    return this.staffUsers.findOne(userId);
  }
}
