import { Test, TestingModule } from '@nestjs/testing';
import { CertificateResolver } from './certificate.resolver';
import { CertificateService } from '../services/certificate.service';

describe('CertificateResolver', () => {
  let resolver: CertificateResolver;
  let mockCertificateService: Partial<CertificateService>;

  beforeEach(async () => {
    mockCertificateService = {
      findAll: jest.fn(),
      getTotalCredits: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificateResolver,
        {
          provide: CertificateService,
          useValue: mockCertificateService,
        },
      ],
    }).compile();

    resolver = module.get<CertificateResolver>(CertificateResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });
});
