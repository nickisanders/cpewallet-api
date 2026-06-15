import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';

export class CreateJurisdictionDto {
  @IsNotEmpty()
  @IsString()
  @Length(2, 2)
  code: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsNumber()
  totalCreditsRequired: number;

  @IsOptional()
  @IsNumber()
  ethicsCreditsRequired?: number;

  @IsNotEmpty()
  @IsNumber()
  reportingPeriodMonths: number;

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
