import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CertificateService } from '../services/certificate.service';
import { Certificate } from '../entities/certificate.entity';
import { PaginationQueryDto } from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';

@Resolver()
export class CertificateResolver {
  constructor(private readonly certificateService: CertificateService) {}

  @Query()
  async certificates(
    @Args('pagination') pagination: PaginationQueryDto,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<PaginatedData<Certificate>> {
    return this.certificateService.findAll(pagination, user);
  }

  @Query()
  async totalCredits(@CurrentUser() user: PrivyVerifiedClaims) {
    return this.certificateService.getTotalCredits(user);
  }

  @Mutation()
  async syncSocietyCertificates(
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<{ count: number }> {
    return this.certificateService.syncSocietyCertificates(user);
  }

  @Mutation()
  async deleteCertificate(
    @Args('id') id: number,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<boolean> {
    return this.certificateService.deleteCertificate(id, user);
  }
}
