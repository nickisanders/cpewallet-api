import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrivyClient, Wallet } from '@privy-io/node';
import { AppConfiguration } from 'src/config/interfaces/config.interface';

@Injectable()
export class PrivyService {
  private readonly logger = new Logger(PrivyService.name);
  private readonly privy: PrivyClient;

  constructor(private readonly configService: ConfigService) {
    const appConfig = this.configService.get<AppConfiguration>('app');

    if (!appConfig?.privyAppId || !appConfig?.privyAppSecret) {
      throw new Error(
        'Privy configuration is missing. Set PRIVY_APP_ID and PRIVY_APP_SECRET.',
      );
    }

    this.privy = new PrivyClient({
      appId: appConfig.privyAppId,
      appSecret: appConfig.privyAppSecret,
    });
  }

  async createWallet(privyUserId: string): Promise<Wallet> {
    const wallet = await this.privy.wallets().create({
      chain_type: 'ethereum',
      owner: {
        user_id: privyUserId,
      },
    });

    this.logger.log(`Wallet created for user ${privyUserId}: ${wallet.id}`);

    return wallet;
  }
}
