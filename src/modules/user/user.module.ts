import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Certificate } from '../certificate/entities/certificate.entity';
import { UserService } from './services/user.service';
import { UserResolver } from './resolvers/user.resolver';
import { PrivyModule } from 'src/integrations/privy/privy.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, Certificate]), PrivyModule],
  providers: [UserService, UserResolver],
  exports: [UserService],
})
export class UserModule {}
