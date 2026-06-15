import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfiguration } from 'src/config/interfaces/config.interface';
import { PrivyClient } from '@privy-io/server-auth';
import { Request } from 'express';

export interface PrivyVerifiedClaims {
  userId: string;
  appId: string;
  issuer: string;
  issuedAt: number;
  expiration: number;
  sessionId: string;
}

@Injectable()
export class PrivyStrategy {
  private readonly logger = new Logger(PrivyStrategy.name);
  private privyClient: PrivyClient;
  private appConfig: AppConfiguration;

  constructor(private readonly configService: ConfigService) {
    const appConfig = this.configService.get<AppConfiguration>('app');

    if (!appConfig?.privyAppId || !appConfig?.privyAppSecret) {
      throw new Error(
        'Privy configuration is missing. Please set PRIVY_APP_ID and PRIVY_APP_SECRET environment variables.',
      );
    }

    this.appConfig = appConfig;
    this.privyClient = new PrivyClient(
      appConfig.privyAppId,
      appConfig.privyAppSecret,
    );
  }

  async validate(request: Request): Promise<PrivyVerifiedClaims> {
    // Extract token from Authorization header (Bearer token)
    const authHeader = request.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    // Also check for token in cookies (if using HTTP-only cookies)
    const cookieToken = request.cookies?.['privy-token'];
    const accessToken = token || cookieToken;

    if (!accessToken) {
      throw new UnauthorizedException({
        message: 'Missing Privy Access Token',
      });
    }

    try {
      // Verify the Privy access token
      const verifiedClaims = await this.privyClient.verifyAuthToken(
        accessToken,
        this.appConfig?.privyVerificationKey,
      );

      return verifiedClaims as PrivyVerifiedClaims;
    } catch (error) {
      this.logger.error('Privy token verification failed: ', error);
      throw new UnauthorizedException({
        message: 'Invalid or expired Privy access token',
        cause: error,
      });
    }
  }
}
