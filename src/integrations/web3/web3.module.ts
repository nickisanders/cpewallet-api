import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Web3Service } from './services/web3.service';

@Module({
  providers: [
    {
      provide: Web3Service,
      useFactory: (configService: ConfigService) => {
        const rpcUrl =
          configService.get<string>('web3.rpcUrl') ||
          process.env.WEB3_RPC_URL ||
          'http://localhost:8545';
        const privateKey = process.env.WEB3_PRIVATE_KEY;
        return new Web3Service(configService, rpcUrl, privateKey);
      },
      inject: [ConfigService],
    },
  ],
  exports: [Web3Service],
})
export class Web3Module {}
