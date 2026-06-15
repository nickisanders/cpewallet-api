// @privy-io/node ships untransformed ESM that Jest's default
// transformIgnorePatterns won't compile. UserService is fully mocked here, so
// the real Privy client is never exercised — stub the package to keep its ESM
// out of the module graph.
jest.mock('@privy-io/node', () => ({}));

import { Test, TestingModule } from '@nestjs/testing';
import { CertificateService } from './certificate.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Certificate } from '../entities/certificate.entity';
import { MediaService } from 'src/modules/media/services/media.service';
import { UserService } from 'src/modules/user/services/user.service';
import { Web3Service } from 'src/integrations/web3/services/web3.service';
import { PrivyStrategy } from 'src/common/strategies/privy.strategy';
import { StudyFieldService } from 'src/modules/study-field/services/study-field.service';
import { Repository } from 'typeorm';
import { CpaSocietyService } from 'src/integrations/cpa-society/services/cpa-society.service';

describe('CertificateService', () => {
  let service: CertificateService;
  let mockCertificateRepository: Partial<Repository<Certificate>>;
  let mockMediaService: Partial<MediaService>;
  let mockUserService: Partial<UserService>;
  let mockWeb3Service: Partial<Web3Service>;
  let mockPrivyStrategy: Partial<PrivyStrategy>;
  let mockStudyFieldService: Partial<StudyFieldService>;

  beforeEach(async () => {
    mockCertificateRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      exists: jest.fn(),
      query: jest.fn().mockResolvedValue([]),
    };

    mockMediaService = {
      create: jest.fn(),
    };

    mockUserService = {
      findOne: jest.fn(),
      createWalletForUser: jest.fn(),
      update: jest.fn(),
    };

    mockWeb3Service = {
      mintCertificate: jest.fn(),
    };

    mockPrivyStrategy = {};

    mockStudyFieldService = {
      findOne: jest.fn().mockResolvedValue({ id: 1, name: 'Technology' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificateService,
        {
          provide: getRepositoryToken(Certificate),
          useValue: mockCertificateRepository,
        },
        {
          provide: CpaSocietyService,
          useValue: {},
        },
        {
          provide: MediaService,
          useValue: mockMediaService,
        },
        {
          provide: UserService,
          useValue: mockUserService,
        },
        {
          provide: Web3Service,
          useValue: mockWeb3Service,
        },
        {
          provide: PrivyStrategy,
          useValue: mockPrivyStrategy,
        },
        {
          provide: StudyFieldService,
          useValue: mockStudyFieldService,
        },
      ],
    }).compile();

    service = module.get<CertificateService>(CertificateService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('submitCertificate minting behavior', () => {
    const mockDto = {
      title: 'Test Course',
      credits: 5,
      organization: 'Test Org',
      dateIssued: new Date().toISOString(),
      participantName: 'Jane Doe',
      location: 'Online',
      deliveryMethod: 'Webinar',
      studyFieldId: 1,
      sponsorID: 'SPONSOR-123',
      stateRegistrationNumber: 'REG-123',
    } as any;

    const mockFile = {
      originalname: 'cert.pdf',
      buffer: Buffer.from('pdf'),
      mimetype: 'application/pdf',
    } as Express.Multer.File;

    const privyUser = { userId: 'privy-user-1' } as any;

    beforeEach(() => {
      // default media and user mocks
      (mockMediaService.create as jest.Mock).mockResolvedValue({
        id: 11,
        url: 'https://example.com/token/1',
      });
      (mockCertificateRepository.create as jest.Mock).mockImplementation(
        (obj: Partial<Certificate>) => obj,
      );
      (mockCertificateRepository.save as jest.Mock).mockResolvedValue({
        id: 99,
      });
    });

    it('handles decimal credit hours correctly', async () => {
      (mockUserService.findOne as jest.Mock).mockResolvedValue({
        id: 42,
        privyId: 'privy-user-1',
        walletAddress: '0xUserWallet',
      });
      (mockWeb3Service.mintCertificate as jest.Mock).mockResolvedValue({
        hash: '0xTxHash',
      });

      const decimalDto = { ...mockDto, credits: 7.5 };
      await service.submitCertificate(decimalDto, mockFile, privyUser);

      expect(mockWeb3Service.mintCertificate as jest.Mock).toHaveBeenCalledWith(
        '0xUserWallet',
        expect.any(String),
        decimalDto.organization,
        decimalDto.participantName,
        decimalDto.title,
        expect.any(BigInt),
        decimalDto.location,
        decimalDto.deliveryMethod,
        expect.any(BigInt),
        'Technology', // studyField.name from mock
        decimalDto.sponsorID,
        decimalDto.stateRegistrationNumber,
      );
    });

    it('skips minting when user has no walletAddress and wallet creation yields none', async () => {
      (mockUserService.findOne as jest.Mock).mockResolvedValue({
        id: 42,
        privyId: 'privy-user-1',
        walletAddress: null,
      });
      (mockUserService.createWalletForUser as jest.Mock).mockResolvedValue({
        address: null,
      });

      const warnSpy = jest.spyOn((service as any).logger, 'warn');

      await service.submitCertificate(mockDto, mockFile, privyUser);

      expect(mockCertificateRepository.save).toHaveBeenCalled();
      expect(
        (mockWeb3Service.mintCertificate as jest.Mock).mock.calls.length,
      ).toBe(0);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('no wallet address'),
      );

      warnSpy.mockRestore();
    });

    it('creates a wallet when DB walletAddress is missing and mints with it', async () => {
      (mockUserService.findOne as jest.Mock).mockResolvedValue({
        id: 42,
        privyId: 'privy-user-1',
        walletAddress: null,
      });
      (mockUserService.createWalletForUser as jest.Mock).mockResolvedValue({
        address: '0xPrivyWallet',
      });
      (mockWeb3Service.mintCertificate as jest.Mock).mockResolvedValue({
        hash: '0xTxHash',
      });

      await service.submitCertificate(mockDto, mockFile, privyUser);

      expect(mockUserService.createWalletForUser).toHaveBeenCalledWith(
        'privy-user-1',
      );
      expect(mockWeb3Service.mintCertificate).toHaveBeenCalledWith(
        '0xPrivyWallet',
        expect.any(String),
        mockDto.organization,
        mockDto.participantName,
        mockDto.title,
        expect.any(BigInt),
        mockDto.location,
        mockDto.deliveryMethod,
        expect.any(BigInt),
        'Technology', // studyField.name from mock
        mockDto.sponsorID,
        mockDto.stateRegistrationNumber,
      );
    });

    it('does not create a wallet when DB walletAddress exists', async () => {
      (mockUserService.findOne as jest.Mock).mockResolvedValue({
        id: 42,
        privyId: 'privy-user-1',
        walletAddress: '0xUserWallet',
      });
      (mockWeb3Service.mintCertificate as jest.Mock).mockResolvedValue({
        hash: '0xTxHash',
      });

      await service.submitCertificate(mockDto, mockFile, privyUser);

      expect(mockUserService.createWalletForUser).not.toHaveBeenCalled();
      expect(mockWeb3Service.mintCertificate).toHaveBeenCalledWith(
        '0xUserWallet',
        expect.any(String),
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.any(BigInt),
        expect.anything(),
        expect.anything(),
        expect.any(BigInt),
        expect.anything(),
        expect.anything(),
        expect.anything(),
      );
    });

    it('stores null and mints empty string when stateRegistrationNumber is omitted', async () => {
      (mockUserService.findOne as jest.Mock).mockResolvedValue({
        id: 42,
        privyId: 'privy-user-1',
        walletAddress: '0xUserWallet',
      });
      (mockWeb3Service.mintCertificate as jest.Mock).mockResolvedValue({
        hash: '0xTxHash',
      });

      const noRegDto = { ...mockDto, stateRegistrationNumber: undefined };
      await service.submitCertificate(noRegDto, mockFile, privyUser);

      // Persisted as null in the DB...
      expect(mockCertificateRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ stateRegistrationNumber: null }),
      );
      // ...but passed as '' on-chain (Solidity strings cannot be null).
      expect(mockWeb3Service.mintCertificate).toHaveBeenCalledWith(
        '0xUserWallet',
        expect.any(String),
        noRegDto.organization,
        noRegDto.participantName,
        noRegDto.title,
        expect.any(BigInt),
        noRegDto.location,
        noRegDto.deliveryMethod,
        expect.any(BigInt),
        'Technology', // studyField.name from mock
        noRegDto.sponsorID,
        '',
      );
    });
  });
});
