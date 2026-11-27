import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { paginated, skip } from '../common/utils/paginate';
import { CreateStaffUserDto } from './dto/create-staff-user.dto';
import { UpdateStaffUserDto } from './dto/update-staff-user.dto';
import { StaffUser } from './staff-user.entity';

const SALT_ROUNDS = 10;

@Injectable()
export class StaffUsersService {
  constructor(
    @InjectRepository(StaffUser) private readonly repo: Repository<StaffUser>,
  ) {}

  async findAll({ page, limit }: PaginationQueryDto) {
    const [data, total] = await this.repo.findAndCount({
      order: { userId: 'ASC' },
      skip: skip(page, limit),
      take: limit,
    });
    return paginated(data, total, page, limit);
  }

  async findOne(userId: number) {
    const user = await this.repo.findOne({ where: { userId } });
    if (!user) throw new NotFoundException('Staff user not found');
    return user;
  }

  findByUsernameWithPassword(username: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.username = :username', { username })
      .getOne();
  }

  async create(dto: CreateStaffUserDto) {
    if (await this.repo.exists({ where: { username: dto.username } })) {
      throw new ConflictException('Username is already taken');
    }
    if (dto.email && (await this.repo.exists({ where: { email: dto.email } }))) {
      throw new ConflictException('Email is already in use');
    }
    const user = this.repo.create({
      fullName: dto.fullName,
      username: dto.username,
      role: dto.role,
      email: dto.email ?? null,
      passwordHash: await bcrypt.hash(dto.password, SALT_ROUNDS),
    });
    const saved = await this.repo.save(user);
    return this.findOne(saved.userId);
  }

  async update(userId: number, dto: UpdateStaffUserDto, actingUserId: number) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }
    const user = await this.findOne(userId);
    if (userId === actingUserId && dto.isActive === false) {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    if (dto.email && dto.email !== user.email) {
      if (await this.repo.exists({ where: { email: dto.email } })) {
        throw new ConflictException('Email is already in use');
      }
    }
    const { password, ...rest } = dto;
    const changes: Partial<StaffUser> = { ...rest };
    if (password) changes.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await this.repo.update(userId, changes);
    return this.findOne(userId);
  }
}
