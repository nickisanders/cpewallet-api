import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { StudyFieldType } from '../entities/study-field.entity';

export class CreateStudyFieldDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsEnum(StudyFieldType)
  type: StudyFieldType;
}
