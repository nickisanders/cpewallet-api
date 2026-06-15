import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserJurisdiction } from '../entities/user-jurisdiction.entity';
import { Jurisdiction } from '../entities/jurisdiction.entity';
import { Certificate } from 'src/modules/certificate/entities/certificate.entity';
import { UserService } from 'src/modules/user/services/user.service';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';
import {
  computeCompliance,
  ComplianceResult,
  CarryoverCertificate,
} from '../utils/carryover';

// TODO(multi-state): these field-of-study names are the Utah definition of
// "ethics". When other jurisdictions are added this must become per-jurisdiction
// config — a state with a differently-named ethics category would otherwise have
// all of its ethics certs misclassified as non-ethics.
const ETHICS_FIELDS = ['regulatory ethics', 'behavioral ethics'];

export interface JurisdictionCompliance extends ComplianceResult {
  jurisdiction: Jurisdiction;
}

@Injectable()
export class ComplianceService {
  constructor(
    @InjectRepository(UserJurisdiction)
    private readonly userJurisdictionRepository: Repository<UserJurisdiction>,
    @InjectRepository(Certificate)
    private readonly certificateRepository: Repository<Certificate>,
    private readonly userService: UserService,
  ) {}

  async getMyComplianceStatus(
    user: PrivyVerifiedClaims,
  ): Promise<JurisdictionCompliance[]> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });
    if (!loggedUser) throw new NotFoundException('User not found');

    const userJurisdictions = await this.userJurisdictionRepository.find({
      where: { userId: loggedUser.id },
      relations: ['jurisdiction'],
    });
    if (userJurisdictions.length === 0) return [];

    const certificates = await this.certificateRepository.find({
      where: { userId: loggedUser.id },
      relations: ['fieldOfStudy'],
    });

    const mapped: CarryoverCertificate[] = certificates.map((c) => ({
      credits: Number(c.credits),
      dateIssued: new Date(c.dateIssued),
      isEthics: ETHICS_FIELDS.includes(
        c.fieldOfStudy?.name?.toLowerCase() ?? '',
      ),
    }));

    const results: JurisdictionCompliance[] = [];
    for (const uj of userJurisdictions) {
      const j = uj.jurisdiction;
      // Per-CPA override wins; otherwise fall back to the jurisdiction default.
      const anchorDate = uj.periodStartDate ?? j.periodAnchorDate;
      if (!anchorDate) {
        // No anchor or override → can't compute period boundaries; skip.
        continue;
      }

      const result = computeCompliance({
        rules: {
          totalCreditsRequired: Number(j.totalCreditsRequired),
          ethicsCreditsRequired: Number(j.ethicsCreditsRequired),
          reportingPeriodMonths: Number(j.reportingPeriodMonths),
          maxCarryoverCredits: Number(j.maxCarryoverCredits),
          ethicsCarryoverAllowed: j.ethicsCarryoverAllowed,
        },
        anchorDate,
        certificates: mapped,
      });

      results.push({ jurisdiction: j, ...result });
    }

    return results;
  }
}
