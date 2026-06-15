import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class VerifyLicenseDto {
  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Z0-9\-]+$/, {
    message: 'License number must contain only letters, numbers, and hyphens',
  })
  @Transform(({ value }) => value?.trim().toUpperCase())
  licenseNumber: string;
}

export enum LicenseStatus {
  AVAILABLE = 'available',
  BOUND = 'bound',
}

export interface VerifyLicenseResponse {
  status: LicenseStatus;
  maskedEmail?: string;
}
