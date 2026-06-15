import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class SyncUserDto {
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  privyId: string;

  @IsOptional()
  @IsString()
  walletAddress?: string;

  // Required for new accounts, optional for returning users.
  // Enforced in AuthService.syncUser because the DTO can't distinguish
  // new signups from returning logins.
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9\-]+$/, {
    message: 'License number must contain only letters, numbers, and hyphens',
  })
  @Transform(({ value }) => value?.trim().toUpperCase())
  cpaLicenseNumber?: string;
}
