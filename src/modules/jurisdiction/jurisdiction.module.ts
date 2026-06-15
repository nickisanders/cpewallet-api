import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Jurisdiction } from './entities/jurisdiction.entity';
import { UserJurisdiction } from './entities/user-jurisdiction.entity';
import { Certificate } from '../certificate/entities/certificate.entity';
import { JurisdictionService } from './services/jurisdiction.service';
import { ComplianceService } from './services/compliance.service';
import { JurisdictionResolver } from './resolvers/jurisdiction.resolver';
import { ComplianceResolver } from './resolvers/compliance.resolver';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Jurisdiction, UserJurisdiction, Certificate]),
    UserModule,
  ],
  providers: [
    JurisdictionService,
    JurisdictionResolver,
    ComplianceService,
    ComplianceResolver,
  ],
  exports: [JurisdictionService],
})
export class JurisdictionModule {}
