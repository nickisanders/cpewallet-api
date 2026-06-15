import { Query, Resolver } from '@nestjs/graphql';
import {
  ComplianceService,
  JurisdictionCompliance,
} from '../services/compliance.service';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';

@Resolver()
export class ComplianceResolver {
  constructor(private readonly complianceService: ComplianceService) {}

  @Query()
  async myComplianceStatus(
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<JurisdictionCompliance[]> {
    return this.complianceService.getMyComplianceStatus(user);
  }
}
