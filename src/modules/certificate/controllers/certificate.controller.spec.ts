import { Test, TestingModule } from '@nestjs/testing';
import { CertificateController } from './certificate.controller';
import { CertificateService } from '../services/certificate.service';

describe('CertificateController', () => {
  let controller: CertificateController;
  let mockCertificateService: Partial<CertificateService>;

  beforeEach(async () => {
    mockCertificateService = {
      submitCertificate: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CertificateController],
      providers: [
        {
          provide: CertificateService,
          useValue: mockCertificateService,
        },
      ],
    }).compile();

    controller = module.get<CertificateController>(CertificateController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
