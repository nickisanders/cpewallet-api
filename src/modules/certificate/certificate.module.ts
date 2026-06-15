import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CertificateResolver } from './resolvers/certificate.resolver';
import { CertificateService } from './services/certificate.service';
import { CertificateParserService } from './services/certificate-parser.service';
import { CertificateController } from './controllers/certificate.controller';
import { Certificate } from './entities/certificate.entity';
import { MediaModule } from '../media/media.module';
import { UserModule } from '../user/user.module';
import { Web3Module } from 'src/integrations/web3/web3.module';
import { StudyFieldModule } from '../study-field/study-field.module';
import { CpaSocietyModule } from 'src/integrations/cpa-society/cpa-society.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Certificate]),
    MediaModule,
    UserModule,
    Web3Module,
    StudyFieldModule,
    CpaSocietyModule,
  ],
  providers: [CertificateResolver, CertificateService, CertificateParserService],
  controllers: [CertificateController],
  exports: [CertificateService],
})
export class CertificateModule {}
