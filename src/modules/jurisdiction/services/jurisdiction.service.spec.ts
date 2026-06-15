// @privy-io/node ships untransformed ESM that Jest's default
// transformIgnorePatterns won't compile. UserService is fully mocked here, so
// the real Privy client is never exercised — stub the package to keep its ESM
// out of the module graph.
jest.mock('@privy-io/node', () => ({}));

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JurisdictionService } from './jurisdiction.service';
import { Jurisdiction } from '../entities/jurisdiction.entity';
import { UserJurisdiction } from '../entities/user-jurisdiction.entity';
import { UserService } from 'src/modules/user/services/user.service';

describe('JurisdictionService.setMyJurisdictionPeriodStart', () => {
  let service: JurisdictionService;
  let mockJurisdictionRepository: Partial<Repository<Jurisdiction>>;
  let mockUserJurisdictionRepository: Partial<Repository<UserJurisdiction>>;
  let mockUserService: Partial<UserService>;

  const privyUser = { userId: 'privy-1' } as any;

  beforeEach(async () => {
    mockJurisdictionRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 1 }),
    };
    mockUserJurisdictionRepository = {
      findOne: jest.fn().mockResolvedValue({ userId: 42, jurisdictionId: 1 }),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    mockUserService = {
      findOne: jest.fn().mockResolvedValue({ id: 42, privyId: 'privy-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JurisdictionService,
        {
          provide: getRepositoryToken(Jurisdiction),
          useValue: mockJurisdictionRepository,
        },
        {
          provide: getRepositoryToken(UserJurisdiction),
          useValue: mockUserJurisdictionRepository,
        },
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<JurisdictionService>(JurisdictionService);
  });

  it('rejects an out-of-range date that native Date would silently roll over', async () => {
    // Regression guard: '2025-02-30' passes `new Date()` (rolls to Mar 2) but
    // the carryover parser rejects it, so it must be rejected here too rather
    // than stored and exploding at query time.
    await expect(
      service.setMyJurisdictionPeriodStart(privyUser, 1, '2025-02-30'),
    ).rejects.toThrow(BadRequestException);
    expect(mockUserJurisdictionRepository.update).not.toHaveBeenCalled();
  });

  it('rejects a malformed date string', async () => {
    await expect(
      service.setMyJurisdictionPeriodStart(privyUser, 1, 'not-a-date'),
    ).rejects.toThrow(BadRequestException);
    expect(mockUserJurisdictionRepository.update).not.toHaveBeenCalled();
  });

  it('stores a valid YYYY-MM-DD date', async () => {
    const ok = await service.setMyJurisdictionPeriodStart(
      privyUser,
      1,
      '2025-01-01',
    );

    expect(ok).toBe(true);
    expect(mockUserJurisdictionRepository.update).toHaveBeenCalledWith(
      { userId: 42, jurisdictionId: 1 },
      { periodStartDate: '2025-01-01' },
    );
  });

  it('clears the override when passed null', async () => {
    const ok = await service.setMyJurisdictionPeriodStart(privyUser, 1, null);

    expect(ok).toBe(true);
    expect(mockUserJurisdictionRepository.update).toHaveBeenCalledWith(
      { userId: 42, jurisdictionId: 1 },
      { periodStartDate: null },
    );
  });
});
