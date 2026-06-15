import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StudyField } from './entities/study-field.entity';
import { StudyFieldService } from './services/study-field.service';
import { StudyFieldResolver } from './resolvers/study-field.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([StudyField])],
  providers: [StudyFieldService, StudyFieldResolver],
  exports: [StudyFieldService],
})
export class StudyFieldModule {}
