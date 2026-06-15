import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from '../services/auth.service';
import {
  VerifyLicenseDto,
  VerifyLicenseResponse,
} from '../dto/verify-license.dto';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('verify-license')
  async verifyLicense(
    @Body() dto: VerifyLicenseDto,
  ): Promise<VerifyLicenseResponse> {
    return this.authService.verifyLicense(dto.licenseNumber);
  }
}
