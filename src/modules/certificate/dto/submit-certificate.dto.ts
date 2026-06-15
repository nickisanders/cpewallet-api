import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsDateString,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SubmitCertificateDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  credits: string;

  @IsNotEmpty()
  @IsString()
  organization: string;

  @IsNotEmpty()
  @IsDateString()
  dateIssued: string;

  @IsNotEmpty()
  @IsString()
  participantName: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsNotEmpty()
  @IsString()
  deliveryMethod: string;

  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  studyFieldId: number;

  @IsNotEmpty()
  @IsString()
  sponsorID: string;

  @IsOptional()
  @IsString()
  stateRegistrationNumber?: string;
}
