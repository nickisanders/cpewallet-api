import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './infrastructure/database/database.module';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import configuration from './config/configuration';
import { validationSchema } from './config/validation';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { Web3Module } from './integrations/web3/web3.module';
import { CertificateModule } from './modules/certificate/certificate.module';
import { FileModule } from './integrations/file/file.module';
import { MediaModule } from './modules/media/media.module';
import { StudyFieldModule } from './modules/study-field/study-field.module';
import { CpaSocietyModule } from './integrations/cpa-society/cpa-society.module';
import { JurisdictionModule } from './modules/jurisdiction/jurisdiction.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppThrottlerGuard } from './common/guards/throttler.guard';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [configuration],
      validationSchema: validationSchema,
    }),
    DatabaseModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      typePaths: ['./**/*.graphql'],
    }),
    UserModule,
    AuthModule,
    Web3Module,
    CertificateModule,
    FileModule,
    MediaModule,
    StudyFieldModule,
    CpaSocietyModule,
    JurisdictionModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
  ],
})
export class AppModule {}
