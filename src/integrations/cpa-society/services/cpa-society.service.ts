import { HttpService } from '@nestjs/axios';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import {
  CpeTranscript,
  CpeTranscriptFormatted,
} from '../interfaces/cpe-transcript.interface';
import { PersonSearch } from '../interfaces/person.interface';
import { mapCpeTranscriptsToFormatted } from '../utils/map-cpe-transcript';

@Injectable()
export class CpaSocietyService {
  private readonly logger = new Logger(CpaSocietyService.name);

  constructor(private readonly httpService: HttpService) {}

  async personSearch(email: string): Promise<PersonSearch> {
    this.logger.log('Searching for person by email');

    try {
      const { data } = await firstValueFrom(
        this.httpService.get('personsearch', {
          params: { email },
        }),
      );

      if (data.ResultCount === 0) {
        throw new NotFoundException('Person not found');
      }

      return data as PersonSearch;
    } catch (error) {
      this.logger.error('CPA society personSearch failed');
      throw new InternalServerErrorException({
        message: error.message || 'Error searching for person',
      });
    }
  }

  async cpeTranscript(id: string): Promise<CpeTranscriptFormatted[]> {
    this.logger.log('Fetching CPE transcript');

    try {
      const { data } = await firstValueFrom(
        this.httpService.get('report/events/cpetranscript', {
          params: {
            id,
            beginevdt: '2025-01-01',
            endevdt: '2026-12-31',
            output: 'nasbareporting',
            includeExternalCpe: false,
          },
        }),
      );

      const rows = Array.isArray(data) ? (data as CpeTranscript[]) : [];
      return mapCpeTranscriptsToFormatted(rows);
    } catch (error) {
      this.logger.error('CPA society cpeTranscript failed');
      throw new InternalServerErrorException({
        message: error.message || 'Error fetching cpe transcript',
      });
    }
  }

}
