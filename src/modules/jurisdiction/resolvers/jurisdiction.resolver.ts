import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { JurisdictionService } from '../services/jurisdiction.service';
import { Jurisdiction } from '../entities/jurisdiction.entity';
import { PaginationQueryDto } from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';
import { CreateJurisdictionDto } from '../dto/create-jurisdiction.dto';
import { UpdateJurisdictionDto } from '../dto/update-jurisdiction.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';

@Resolver()
export class JurisdictionResolver {
  constructor(private readonly jurisdictionService: JurisdictionService) {}

  @Query()
  async jurisdictions(
    @Args('pagination') pagination: PaginationQueryDto,
  ): Promise<PaginatedData<Jurisdiction>> {
    return this.jurisdictionService.findAll(pagination);
  }

  @Query()
  async jurisdiction(@Args('id') id: number): Promise<Jurisdiction> {
    return this.jurisdictionService.findOne(id);
  }

  @Query()
  async myJurisdictions(
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<Jurisdiction[]> {
    return this.jurisdictionService.getMyJurisdictions(user);
  }

  @Mutation()
  async createJurisdiction(
    @Args('input') input: CreateJurisdictionDto,
  ): Promise<Jurisdiction> {
    return this.jurisdictionService.create(input);
  }

  @Mutation()
  async updateJurisdiction(
    @Args('id') id: number,
    @Args('input') input: UpdateJurisdictionDto,
  ): Promise<Jurisdiction> {
    return this.jurisdictionService.update(id, input);
  }

  @Mutation()
  async deleteJurisdiction(@Args('id') id: number): Promise<boolean> {
    await this.jurisdictionService.remove(id);
    return true;
  }

  @Mutation()
  async addMyJurisdiction(
    @Args('jurisdictionId') jurisdictionId: number,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<Jurisdiction> {
    return this.jurisdictionService.addMyJurisdiction(user, jurisdictionId);
  }

  @Mutation()
  async removeMyJurisdiction(
    @Args('jurisdictionId') jurisdictionId: number,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<boolean> {
    return this.jurisdictionService.removeMyJurisdiction(user, jurisdictionId);
  }

  @Mutation()
  async setMyJurisdictionPeriodStart(
    @Args('jurisdictionId') jurisdictionId: number,
    // Nullable: null clears the override and reverts to the jurisdiction default.
    @Args('periodStartDate') periodStartDate: string | null,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<boolean> {
    return this.jurisdictionService.setMyJurisdictionPeriodStart(
      user,
      jurisdictionId,
      periodStartDate,
    );
  }
}
