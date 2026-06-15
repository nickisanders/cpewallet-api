import { Module } from '@nestjs/common';
import { PrivyService } from './services/privy.service';

@Module({
  providers: [PrivyService],
  exports: [PrivyService],
})
export class PrivyModule {}
