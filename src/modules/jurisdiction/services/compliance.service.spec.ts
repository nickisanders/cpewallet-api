// @privy-io/node ships untransformed ESM that Jest's default
// transformIgnorePatterns won't compile. UserService is fully mocked here, so
// the real Privy client is never exercised — stub the package to keep its ESM
// out of the module graph.
jest.mock('@privy-io/node', () => ({}));

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ComplianceService } from './compliance.service';
import { UserJurisdiction } from '../entities/user-jurisdiction.entity';
import { Jurisdiction } from '../entities/jurisdiction.entity';
import { Certificate } from 'src/modules/certificate/entities/certificate.entity';
import { UserService } from 'src/modules/user/services/user.service';

// A very long reporting period means the current period spans every plausible
// "now", so results don't depend on the wall clock the service reads via
// computeCompliance's default asOf.
const LONG_PERIOD_MONTHS = 1200; // 100 years

function jurisdiction(overrides: Partial<Jurisdiction> = {}): Jurisdiction {
  return {
    id: 1,
    code: 'UT',
    name: 'Utah',
    totalCreditsRequired: 80,
    ethicsCreditsRequired: 4,
    reportingPeriodMonths: LONG_PERIOD_MONTHS,
    maxCarryoverCredits: 40,
    ethicsCarryoverAllowed: false,
    periodAnchorDate: '2000-01-01',
    ...overrides,
  } as Jurisdiction;
}

function userJurisdiction(
  j: Jurisdiction,
  periodStartDate: string | null = null,
): UserJurisdiction {
  return { jurisdiction: j, periodStartDate } as UserJurisdiction;
}

function cert(name: string | null, credits: number): Partial<Certificate> {
  return {
    credits,
    dateIssued: new Date('2021-01-01T00:00:00Z'),
    fieldOfStudy: name ? ({ name } as any) : null,
  };
}

describe('ComplianceService.getMyComplianceStatus', () => {
  let service: ComplianceService;
  let mockUserJurisdictionRepository: Partial<Repository<UserJurisdiction>>;
  let mockCertificateRepository: Partial<Repository<Certificate>>;
  let mockUserService: Partial<UserService>;

  beforeEach(async () => {
    mockUserJurisdictionRepository = { find: jest.fn() };
    mockCertificateRepository = { find: jest.fn().mockResolvedValue([]) };
    mockUserService = {
      findOne: jest.fn().mockResolvedValue({ id: 42, privyId: 'privy-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComplianceService,
        {
          provide: getRepositoryToken(UserJurisdiction),
          useValue: mockUserJurisdictionRepository,
        },
        {
          provide: getRepositoryToken(Certificate),
          useValue: mockCertificateRepository,
        },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<ComplianceService>(ComplianceService);
  });

  const privyUser = { userId: 'privy-1' } as any;

  it('throws NotFoundException when the user does not exist', async () => {
    (mockUserService.findOne as jest.Mock).mockResolvedValue(null);

    await expect(service.getMyComplianceStatus(privyUser)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns an empty array when the user has no jurisdictions', async () => {
    (mockUserJurisdictionRepository.find as jest.Mock).mockResolvedValue([]);

    const result = await service.getMyComplianceStatus(privyUser);

    expect(result).toEqual([]);
    // Certificates need not be fetched when there are no jurisdictions.
    expect(mockCertificateRepository.find).not.toHaveBeenCalled();
  });

  it('classifies certificates by ethics field-of-study name', async () => {
    (mockUserJurisdictionRepository.find as jest.Mock).mockResolvedValue([
      userJurisdiction(jurisdiction()),
    ]);
    (mockCertificateRepository.find as jest.Mock).mockResolvedValue([
      cert('Regulatory Ethics', 4), // ethics
      cert('Behavioral Ethics', 2), // ethics (different casing matched lower)
      cert('Accounting', 10), // not ethics
      cert(null, 5), // no field of study → not ethics
    ]);

    const [status] = await service.getMyComplianceStatus(privyUser);

    expect(status.earnedThisPeriod).toBe(21);
    expect(status.ethicsEarnedThisPeriod).toBe(6);
  });

  it('uses the per-CPA periodStartDate override over the jurisdiction anchor', async () => {
    (mockUserJurisdictionRepository.find as jest.Mock).mockResolvedValue([
      userJurisdiction(
        jurisdiction({ periodAnchorDate: '2000-01-01' }),
        '2020-01-01',
      ),
    ]);

    const [status] = await service.getMyComplianceStatus(privyUser);

    // The 2020 override wins; the 2000 jurisdiction anchor is ignored.
    expect(status.periodStart).toBe('2020-01-01');
  });

  it('falls back to the jurisdiction anchor when no override is set', async () => {
    (mockUserJurisdictionRepository.find as jest.Mock).mockResolvedValue([
      userJurisdiction(jurisdiction({ periodAnchorDate: '2000-01-01' }), null),
    ]);

    const [status] = await service.getMyComplianceStatus(privyUser);

    expect(status.periodStart).toBe('2000-01-01');
  });

  it('skips jurisdictions that have neither an override nor an anchor', async () => {
    (mockUserJurisdictionRepository.find as jest.Mock).mockResolvedValue([
      userJurisdiction(
        jurisdiction({ id: 1, periodAnchorDate: null }), // skipped
        null,
      ),
      userJurisdiction(
        jurisdiction({ id: 2, periodAnchorDate: '2000-01-01' }), // kept
        null,
      ),
    ]);

    const result = await service.getMyComplianceStatus(privyUser);

    expect(result).toHaveLength(1);
    expect(result[0].jurisdiction.id).toBe(2);
  });
});
