import {
  Injectable,
  Logger,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { UserService } from '../../user/services/user.service';
import { User } from '../../user/entities/user.entity';
import { SyncUserDto } from '../dto/syncUser.dto';
import {
  LicenseStatus,
  VerifyLicenseResponse,
} from '../dto/verify-license.dto';
import { isUniqueViolation } from 'src/common/utils/database';
import { JurisdictionService } from 'src/modules/jurisdiction/services/jurisdiction.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly jurisdictionService: JurisdictionService,
  ) {}

  async verifyLicense(licenseNumber: string): Promise<VerifyLicenseResponse> {
    this.logger.log('License verification requested');

    const existingUser =
      await this.userService.findByCpaLicenseNumber(licenseNumber);

    if (existingUser) {
      this.logger.log('License already bound to existing account');
      return {
        status: LicenseStatus.BOUND,
        maskedEmail: existingUser.email
          ? this.maskEmail(existingUser.email)
          : undefined,
      };
    }

    this.logger.log('License available');
    return { status: LicenseStatus.AVAILABLE };
  }

  async syncUser(input: SyncUserDto): Promise<User> {
    this.logger.log(`Syncing user with privyId ${input.privyId}`);

    let user = await this.userService.findByEmail(input.email);

    if (!user) {
      if (!input.cpaLicenseNumber) {
        throw new BadRequestException(
          'CPA license number is required to create a new account',
        );
      }

      try {
        user = await this.userService.create(
          input.email,
          input.privyId,
          input.walletAddress,
          input.cpaLicenseNumber,
        );
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ConflictException(
            'This license number is already associated with another account',
          );
        }
        throw error;
      }

      await this.assignDefaultJurisdiction(user.id);

      return user;
    }

    if (input.cpaLicenseNumber && !user.cpaLicenseNumber) {
      const alreadyBound = await this.userService.findByCpaLicenseNumber(
        input.cpaLicenseNumber,
      );

      if (alreadyBound && alreadyBound.id !== user.id) {
        throw new ConflictException(
          'This license number is already associated with another account',
        );
      }

      try {
        user = await this.userService.update(
          { cpaLicenseNumber: input.cpaLicenseNumber },
          user.privyId,
        );
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ConflictException(
            'This license number is already associated with another account',
          );
        }
        throw error;
      }
    }

    return user;
  }

  private async assignDefaultJurisdiction(userId: number): Promise<void> {
    try {
      const jurisdictions = await this.jurisdictionService.findAll({} as any);
      const utah = jurisdictions.data.find((j) => j.code === 'UT');
      if (utah) {
        await this.jurisdictionService.addUserJurisdiction(userId, utah.id);
      }
    } catch (error) {
      this.logger.error('Failed to assign default jurisdiction', error);
    }
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    const maskedLocal = local.length <= 2 ? '***' : `${local[0]}***`;
    const [domainName, ...tld] = domain.split('.');
    const maskedDomain =
      domainName.length <= 2
        ? '***'
        : `${domainName[0]}***`;
    return `${maskedLocal}@${maskedDomain}.${tld.join('.')}`;
  }
}
