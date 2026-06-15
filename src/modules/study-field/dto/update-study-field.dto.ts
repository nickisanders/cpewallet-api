import { IsEnum, IsOptional, IsString } from 'class-validator';
import { StudyFieldType } from '../entities/study-field.entity';

export class UpdateStudyFieldDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(StudyFieldType)
  type?: StudyFieldType;
}
