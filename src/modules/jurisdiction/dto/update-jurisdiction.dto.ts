import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';

export class UpdateJurisdictionDto {
  @IsOptional()
  @IsString()
  @Length(2, 2)
  code?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  totalCreditsRequired?: number;

  @IsOptional()
  @IsNumber()
  ethicsCreditsRequired?: number;

  @IsOptional()
  @IsNumber()
  reportingPeriodMonths?: number;

  @IsOptional()
  @IsNumber()
  maxCarryoverCredits?: number;

  @IsOptional()
  @IsBoolean()
  ethicsCarryoverAllowed?: boolean;

  @IsOptional()
  @IsNumber()
  nanoLearningCreditCap?: number;
}
