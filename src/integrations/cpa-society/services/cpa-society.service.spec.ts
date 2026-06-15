import { Test, TestingModule } from '@nestjs/testing';
import { CpaSocietyService } from './cpa-society.service';

describe('CpaSocietyService', () => {
  let service: CpaSocietyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CpaSocietyService],
    }).compile();

    service = module.get<CpaSocietyService>(CpaSocietyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
