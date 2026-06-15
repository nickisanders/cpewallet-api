import { NestFactory } from '@nestjs/core';
import { Logger, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { SQLModuleConfigAsync } from './postgres/postgres.config';
import configuration from 'src/config/configuration';
import { validationSchema } from 'src/config/validation';
import { StudyField, StudyFieldType } from 'src/modules/study-field/entities/study-field.entity';
import { Jurisdiction } from 'src/modules/jurisdiction/entities/jurisdiction.entity';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';

const STUDY_FIELDS: { name: string; type: StudyFieldType }[] = [
  { name: 'Accounting', type: StudyFieldType.TECHNICAL },
  { name: 'Accounting (Governmental)', type: StudyFieldType.TECHNICAL },
  { name: 'Auditing', type: StudyFieldType.TECHNICAL },
  { name: 'Auditing (Governmental)', type: StudyFieldType.TECHNICAL },
  { name: 'Business Law', type: StudyFieldType.TECHNICAL },
  { name: 'Economics', type: StudyFieldType.TECHNICAL },
  { name: 'Finance', type: StudyFieldType.TECHNICAL },
  { name: 'Information Technology', type: StudyFieldType.TECHNICAL },
  { name: 'Management Services', type: StudyFieldType.TECHNICAL },
  { name: 'Regulatory Ethics', type: StudyFieldType.TECHNICAL },
  { name: 'Specialized Knowledge', type: StudyFieldType.TECHNICAL },
  { name: 'Statistics', type: StudyFieldType.TECHNICAL },
  { name: 'Taxes', type: StudyFieldType.TECHNICAL },
  { name: 'Behavioral Ethics', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Business Management & Organization', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Communications and Marketing', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Computer Software & Applications', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Personal Development', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Personnel/Human Resources', type: StudyFieldType.NON_TECHNICAL },
  { name: 'Production', type: StudyFieldType.NON_TECHNICAL },
];

const JURISDICTIONS: Omit<Jurisdiction, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    code: 'UT',
    name: 'Utah',
    totalCreditsRequired: 80,
    ethicsCreditsRequired: 4,
    reportingPeriodMonths: 24,
    maxCarryoverCredits: 40,
    ethicsCarryoverAllowed: false,
    nanoLearningCreditCap: null,
    periodAnchorDate: '2025-01-01',
  },
];

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [configuration],
      validationSchema,
    }),
    TypeOrmModule.forRootAsync(SQLModuleConfigAsync),
    TypeOrmModule.forFeature([StudyField, Jurisdiction]),
  ],
})
class SeedModule {}

async function seed() {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(SeedModule);

  const studyFieldRepo = app.get<Repository<StudyField>>(
    getRepositoryToken(StudyField),
  );
  const jurisdictionRepo = app.get<Repository<Jurisdiction>>(
    getRepositoryToken(Jurisdiction),
  );

  const studyFieldCount = await studyFieldRepo.count();
  if (studyFieldCount === 0) {
    await studyFieldRepo.save(
      STUDY_FIELDS.map((sf) => studyFieldRepo.create(sf)),
    );
    logger.log(`Seeded ${STUDY_FIELDS.length} study fields`);
  } else {
    logger.log(`Study fields already seeded (${studyFieldCount} rows)`);
  }

  const jurisdictionCount = await jurisdictionRepo.count();
  if (jurisdictionCount === 0) {
    await jurisdictionRepo.save(
      JURISDICTIONS.map((j) => jurisdictionRepo.create(j)),
    );
    logger.log(`Seeded ${JURISDICTIONS.length} jurisdictions`);
  } else {
    logger.log(`Jurisdictions already seeded (${jurisdictionCount} rows)`);
  }

  await app.close();
  logger.log('Seed complete');
}

seed();
