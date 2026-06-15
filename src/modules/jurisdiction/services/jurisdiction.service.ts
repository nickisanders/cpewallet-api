import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Jurisdiction } from '../entities/jurisdiction.entity';
import { UserJurisdiction } from '../entities/user-jurisdiction.entity';
import { CreateJurisdictionDto } from '../dto/create-jurisdiction.dto';
import { UpdateJurisdictionDto } from '../dto/update-jurisdiction.dto';
import {
  OrderDir,
  PaginationQueryDto,
} from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';
import { UserService } from 'src/modules/user/services/user.service';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';
import { toUtcDate } from '../utils/carryover';

@Injectable()
export class JurisdictionService {
  constructor(
    @InjectRepository(Jurisdiction)
    private readonly jurisdictionRepository: Repository<Jurisdiction>,
    @InjectRepository(UserJurisdiction)
    private readonly userJurisdictionRepository: Repository<UserJurisdiction>,
    private readonly userService: UserService,
  ) {}

  private async resolveUserId(user: PrivyVerifiedClaims): Promise<number> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });
    if (!loggedUser) throw new NotFoundException('User not found');
    return loggedUser.id;
  }

  async create(dto: CreateJurisdictionDto): Promise<Jurisdiction> {
    const jurisdiction = this.jurisdictionRepository.create(dto);
    return this.jurisdictionRepository.save(jurisdiction);
  }

  async findAll(
    pagination: PaginationQueryDto,
  ): Promise<PaginatedData<Jurisdiction>> {
    const {
      limit = 10,
      skip = 0,
      orderBy = 'jurisdiction.name',
      orderByDir = OrderDir.ASC,
    } = pagination || {};

    const query = this.jurisdictionRepository
      .createQueryBuilder('jurisdiction')
      .orderBy(orderBy, orderByDir)
      .skip(skip)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      pagingMeta: {
        count: total,
        startIndex: skip,
        endIndex: skip + limit,
        hasNextPage: skip + limit < total,
      },
      data,
    };
  }

  async findOne(id: number): Promise<Jurisdiction> {
    const jurisdiction = await this.jurisdictionRepository.findOne({
      where: { id },
    });

    if (!jurisdiction) {
      throw new NotFoundException(`Jurisdiction with id ${id} not found`);
    }

    return jurisdiction;
  }

  async update(id: number, dto: UpdateJurisdictionDto): Promise<Jurisdiction> {
    await this.jurisdictionRepository.update({ id }, dto);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const result = await this.jurisdictionRepository.delete({ id });

    if (result.affected === 0) {
      throw new NotFoundException(`Jurisdiction with id ${id} not found`);
    }
  }

  async addUserJurisdiction(
    userId: number,
    jurisdictionId: number,
  ): Promise<UserJurisdiction> {
    await this.findOne(jurisdictionId);

    const existing = await this.userJurisdictionRepository.findOne({
      where: { userId, jurisdictionId },
    });
    if (existing) return existing;

    const uj = this.userJurisdictionRepository.create({
      userId,
      jurisdictionId,
    });
    return this.userJurisdictionRepository.save(uj);
  }

  async removeUserJurisdiction(
    userId: number,
    jurisdictionId: number,
  ): Promise<void> {
    await this.userJurisdictionRepository.delete({ userId, jurisdictionId });
  }

  async getUserJurisdictions(userId: number): Promise<Jurisdiction[]> {
    const userJurisdictions = await this.userJurisdictionRepository.find({
      where: { userId },
      relations: ['jurisdiction'],
    });
    return userJurisdictions.map((uj) => uj.jurisdiction);
  }

  async getMyJurisdictions(user: PrivyVerifiedClaims): Promise<Jurisdiction[]> {
    const userId = await this.resolveUserId(user);
    return this.getUserJurisdictions(userId);
  }

  async addMyJurisdiction(
    user: PrivyVerifiedClaims,
    jurisdictionId: number,
  ): Promise<Jurisdiction> {
    const userId = await this.resolveUserId(user);
    await this.addUserJurisdiction(userId, jurisdictionId);
    return this.findOne(jurisdictionId);
  }

  async removeMyJurisdiction(
    user: PrivyVerifiedClaims,
    jurisdictionId: number,
  ): Promise<boolean> {
    const userId = await this.resolveUserId(user);
    await this.removeUserJurisdiction(userId, jurisdictionId);
    return true;
  }

  /**
   * Set (or clear) the CPA's reporting-period start override for a jurisdiction.
   * Ensures the user is enrolled in the jurisdiction first. Editable from the
   * user's profile; null reverts to the jurisdiction default.
   */
  async setMyJurisdictionPeriodStart(
    user: PrivyVerifiedClaims,
    jurisdictionId: number,
    periodStartDate: string | null,
  ): Promise<boolean> {
    if (periodStartDate !== null) {
      // Validate with the exact same parser the carryover math uses at query
      // time, so a value that is stored here can never be rejected later (e.g.
      // '2025-02-30', which native Date silently rolls forward but toUtcDate
      // rejects as out of range).
      try {
        toUtcDate(periodStartDate);
      } catch {
        throw new BadRequestException(
          'periodStartDate must be a valid YYYY-MM-DD date or null',
        );
      }
    }

    const userId = await this.resolveUserId(user);
    await this.addUserJurisdiction(userId, jurisdictionId);
    await this.userJurisdictionRepository.update(
      { userId, jurisdictionId },
      { periodStartDate },
    );
    return true;
  }
}
