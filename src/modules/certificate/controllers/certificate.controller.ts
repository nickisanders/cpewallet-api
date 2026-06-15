import {
  Body,
  Controller,
  Get,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { CertificateService } from '../services/certificate.service';
import {
  CertificateParserService,
  ParsedCertificate,
} from '../services/certificate-parser.service';
import { SubmitCertificateDto } from '../dto/submit-certificate.dto';
import { Certificate } from '../entities/certificate.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';

@Controller('certificate')
export class CertificateController {
  constructor(
    private readonly certificateService: CertificateService,
    private readonly certificateParserService: CertificateParserService,
  ) {}

  @Post('submit')
  @UseInterceptors(FileInterceptor('file'))
  async submitCertificate(
    @Body() dto: SubmitCertificateDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: PrivyVerifiedClaims,
  ): Promise<Certificate> {
    return this.certificateService.submitCertificate(dto, file, user);
  }

  @Post('parse')
  @UseInterceptors(FileInterceptor('file'))
  async parseCertificate(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ParsedCertificate> {
    return this.certificateParserService.parse(file);
  }

  @Get('export')
  async exportCsv(
    @CurrentUser() user: PrivyVerifiedClaims,
    @Res() res: Response,
  ) {
    const csv = await this.certificateService.exportCsv(user);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="cpe-credits.csv"',
    );
    res.send(csv);
  }
}
