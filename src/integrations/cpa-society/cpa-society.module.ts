import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CpaSocietyConfiguration } from 'src/config/interfaces/config.interface';
import { CpaSocietyService } from './services/cpa-society.service';

@Module({
  imports: [
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const cpaConfig = configService.get(
          'cpaSociety',
        ) as CpaSocietyConfiguration;

        return {
          baseURL: cpaConfig.apiUrl,
          headers: {
            apiuser: cpaConfig.apiUser,
            apikey: cpaConfig.apiKey,
          },
        };
      },
    }),
  ],
  providers: [CpaSocietyService],
  exports: [CpaSocietyService],
})
export class CpaSocietyModule {}
