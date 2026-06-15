import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UserModule } from '../user/user.module';
import { AuthService } from './services/auth.service';
import { AuthResolver } from './resolvers/auth.resolver';
import { AuthController } from './controllers/auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { ConfigService } from '@nestjs/config';
import { AppConfiguration } from 'src/config/interfaces/config.interface';
import { PrivyStrategy } from 'src/common/strategies/privy.strategy';
import { APP_GUARD } from '@nestjs/core';
import { AuthPrivyGuard } from 'src/common/guards/auth.guard';
import { PrivyModule } from 'src/integrations/privy/privy.module';
import { JurisdictionModule } from '../jurisdiction/jurisdiction.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    UserModule,
    PrivyModule,
    JurisdictionModule,
    JwtModule.registerAsync({
      useFactory: (configService: ConfigService) => {
        const appConfig = configService.get<AppConfiguration>('app');
        return {
          secret: appConfig?.jwtSecret as string,
          signOptions: { expiresIn: appConfig?.jwtExpiration as any },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthResolver,
    PrivyStrategy,
    {
      provide: APP_GUARD,
      useClass: AuthPrivyGuard,
    },
  ],
  exports: [AuthService, TypeOrmModule],
})
export class AuthModule {}
