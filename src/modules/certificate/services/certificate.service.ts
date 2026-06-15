import {
  Injectable,
  Logger,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubmitCertificateDto } from '../dto/submit-certificate.dto';
import { MediaService } from 'src/modules/media/services/media.service';
import {
  Certificate,
  CertificateSource,
  MintStatus,
} from '../entities/certificate.entity';
import {
  OrderDir,
  PaginationQueryDto,
} from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';
import { PrivyVerifiedClaims } from 'src/common/strategies/privy.strategy';
import { UserService } from 'src/modules/user/services/user.service';
import { Web3Service } from 'src/integrations/web3/services/web3.service';
import { StudyFieldService } from 'src/modules/study-field/services/study-field.service';
import { CpaSocietyService } from 'src/integrations/cpa-society/services/cpa-society.service';
import {
  buildStudyFieldIdByNormalizedName,
  resolveStudyFieldIdFromSubjectArea,
} from '../utils/study-field-lookup';
import { parseLocation, formatDate, escapeCsvField } from '../utils/csv';
import { Media } from 'src/modules/media/entities/media.entity';
import { StudyFieldType } from 'src/modules/study-field/entities/study-field.entity';

@Injectable()
export class CertificateService {
  private readonly logger = new Logger(CertificateService.name);

  constructor(
    @InjectRepository(Certificate)
    private readonly certificateRepository: Repository<Certificate>,
    private readonly mediaService: MediaService,
    private readonly userService: UserService,
    private readonly web3Service: Web3Service,
    private readonly studyFieldService: StudyFieldService,
    private readonly cpaSocietyService: CpaSocietyService,
  ) {}

  async submitCertificate(
    dto: SubmitCertificateDto,
    file: Express.Multer.File,
    user: PrivyVerifiedClaims,
  ): Promise<Certificate> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });

    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    const studyField = await this.studyFieldService.findOne(dto.studyFieldId);

    try {
      let media: Media | null = null;
      if (file) {
        // Upload file to storage and create media record
        media = await this.mediaService.create(file, 'certificates');

        if (!media) {
          throw new BadRequestException('Failed to upload file');
        }
      }

      // Create certificate record
      const certificate = this.certificateRepository.create({
        source: CertificateSource.PORTAL,
        title: dto.title,
        credits: parseFloat(dto.credits),
        organization: dto.organization,
        dateIssued: new Date(dto.dateIssued),
        participantName: dto.participantName,
        location: dto.location ?? null,
        deliveryMethod: dto.deliveryMethod,
        studyFieldId: dto.studyFieldId,
        sponsorID: dto.sponsorID,
        stateRegistrationNumber: dto.stateRegistrationNumber ?? null,
        courseNumber: null,
        mediaId: media?.id ?? null,
        userId: loggedUser.id,
      });

      const savedCertificate =
        await this.certificateRepository.save(certificate);

      // Mint NFT certificate on blockchain
      try {
        // Use DB wallet address, or create a new wallet from Privy if missing
        let toAddress: string | null = loggedUser.walletAddress;
        if (!toAddress) {
          const wallet = await this.userService.createWalletForUser(
            user.userId,
          );
          toAddress = wallet.address;
        }

        if (!toAddress) {
          this.logger.warn('User has no wallet address; skipping NFT mint.');
        } else {
          const receipt = await this.web3Service.mintCertificate(
            toAddress,
            media?.url ?? '',
            dto.organization,
            dto.participantName,
            dto.title,
            BigInt(new Date(dto.dateIssued).getTime()),
            dto.location ?? '',
            dto.deliveryMethod,
            BigInt(Math.round(parseFloat(dto.credits) * 100)),
            studyField.name,
            dto.sponsorID,
            // Stored as null in the DB, but the on-chain contract takes a
            // Solidity `string` (no null type), so an absent value is '' here.
            dto.stateRegistrationNumber ?? '',
          );

          await this.certificateRepository.update(
            { id: savedCertificate.id },
            {
              mintStatus: MintStatus.MINTED,
              transactionHash: receipt.hash,
            },
          );

          this.logger.log(`Certificate NFT minted: ${receipt.hash}`);
        }
      } catch (web3Error) {
        await this.certificateRepository.update(
          { id: savedCertificate.id },
          {
            mintStatus: MintStatus.FAILED,
          },
        );
        this.logger.error('Error minting NFT certificate:', web3Error);
      }

      this.logger.log(`Certificate submitted: ${dto.title}`);

      return savedCertificate;
    } catch (error) {
      this.logger.error('Error submitting certificate:', error);
      throw error;
    }
  }

  async findAll(
    pagination: PaginationQueryDto,
    user: PrivyVerifiedClaims,
  ): Promise<PaginatedData<Certificate>> {
    const {
      limit = 10,
      skip = 0,
      orderBy = 'certificate.dateIssued',
      orderByDir = OrderDir.DESC,
    } = pagination || {};

    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });

    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    const query = this.certificateRepository.createQueryBuilder('certificate');

    query.leftJoinAndSelect('certificate.media', 'media');
    query.leftJoinAndSelect('certificate.user', 'user');
    query.leftJoinAndSelect('certificate.fieldOfStudy', 'fieldOfStudy');
    query.where('certificate.userId = :userId', { userId: loggedUser.id });
    query.orderBy(orderBy, orderByDir);
    query.skip(skip);
    query.take(limit);

    const certificates = await query.getMany();

    const total = await query.getCount();

    return {
      pagingMeta: {
        count: total,
        startIndex: skip,
        endIndex: skip + limit,
        hasNextPage: skip + limit < total,
      },
      data: certificates,
    };
  }

  async deleteCertificate(
    id: number,
    user: PrivyVerifiedClaims,
  ): Promise<boolean> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });
    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    const certificate = await this.certificateRepository.findOne({
      where: { id },
    });
    if (!certificate) {
      throw new NotFoundException(`Certificate with id ${id} not found`);
    }

    if (certificate.userId !== loggedUser.id) {
      throw new ForbiddenException(
        'You can only delete your own certificates',
      );
    }

    const { mediaId } = certificate;

    // Remove the certificate first so the media FK isn't violated.
    await this.certificateRepository.delete({ id });

    if (mediaId) {
      try {
        await this.mediaService.delete(mediaId);
      } catch (error) {
        this.logger.warn(
          `Certificate ${id} deleted, but failed to delete media ${mediaId}`,
          error,
        );
      }
    }

    this.logger.log(`Certificate deleted: ${id}`);
    return true;
  }

  async getTotalCredits(user: PrivyVerifiedClaims): Promise<{
    totalCredits: number;
    ethicsCredits: number;
    technicalCredits: number;
    nonTechnicalCredits: number;
  }> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });

    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    const certificates = await this.certificateRepository.find({
      where: { userId: loggedUser.id },
      relations: ['fieldOfStudy'],
    });

    const ETHICS_FIELDS = ['regulatory ethics', 'behavioral ethics'];

    let totalCredits = 0;
    let ethicsCredits = 0;
    let technicalCredits = 0;
    let nonTechnicalCredits = 0;

    for (const cert of certificates) {
      totalCredits += cert.credits;

      const fieldName = cert.fieldOfStudy?.name?.toLowerCase();
      if (fieldName && ETHICS_FIELDS.includes(fieldName)) {
        ethicsCredits += cert.credits;
      }

      if (cert.fieldOfStudy?.type === StudyFieldType.TECHNICAL) {
        technicalCredits += cert.credits;
      } else if (cert.fieldOfStudy?.type === StudyFieldType.NON_TECHNICAL) {
        nonTechnicalCredits += cert.credits;
      }
    }

    return { totalCredits, ethicsCredits, technicalCredits, nonTechnicalCredits };
  }

  async exportCsv(user: PrivyVerifiedClaims): Promise<string> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });

    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    const certificates = await this.certificateRepository.find({
      where: { userId: loggedUser.id },
      relations: ['fieldOfStudy'],
      order: { dateIssued: 'ASC' },
    });

    const headers = [
      'Delivery Method',
      'Program Type',
      'Title',
      'Course Number',
      'Description',
      'Start Date',
      'End Date',
      'Country',
      'State',
      'City',
      'Provider',
      'NASBA Provider ID',
      'Subject Area',
      'CPE Credit',
    ];

    const rows = certificates.map((cert) => {
      const [city, state, country] = parseLocation(cert.location);
      const dateStr = formatDate(cert.dateIssued);

      return [
        cert.deliveryMethod || '',
        '',
        cert.title || '',
        cert.courseNumber || '',
        '',
        dateStr,
        dateStr,
        country,
        state,
        city,
        cert.organization || '',
        cert.sponsorID || '',
        cert.fieldOfStudy?.name || '',
        cert.credits?.toString() || '0',
      ];
    });

    const csvRows = [headers, ...rows].map((row) =>
      row.map((field) => escapeCsvField(field)).join(','),
    );

    return csvRows.join('\n');
  }

  async syncSocietyCertificates(
    user: PrivyVerifiedClaims,
  ): Promise<{ count: number }> {
    const loggedUser = await this.userService.findOne({
      where: { privyId: user.userId },
    });

    if (!loggedUser) {
      throw new NotFoundException('User not found');
    }

    // Prefer the UACPA/society email when the CPA registered there with a
    // different address than their account email.
    const email = loggedUser.societyEmail || loggedUser.email;

    const personSearch = await this.cpaSocietyService.personSearch(email);

    const cpeTranscript = await this.cpaSocietyService.cpeTranscript(
      personSearch.PersonID,
    );

    const studyFields = await this.studyFieldService.findAllForSync();
    const studyIdByName = buildStudyFieldIdByNormalizedName(studyFields);

    let toAddress: string | null = loggedUser.walletAddress;
    if (!toAddress) {
      try {
        const wallet = await this.userService.createWalletForUser(user.userId);
        toAddress = wallet.address;
      } catch (walletError) {
        this.logger.error('Error creating wallet for user:', walletError);
      }
    }

    let importedCount = 0;

    for (const transcript of cpeTranscript) {
      const courseNumber = transcript.courseNumber?.trim();

      if (courseNumber) {
        const alreadyExists = await this.certificateRepository.exists({
          where: {
            userId: loggedUser.id,
            courseNumber,
            source: CertificateSource.SOCIETY,
          },
        });

        if (alreadyExists) {
          continue;
        }

        const studyFieldId = resolveStudyFieldIdFromSubjectArea(
          transcript.subjectArea,
          studyIdByName,
        );

        const certificate = this.certificateRepository.create({
          source: CertificateSource.SOCIETY,
          title: transcript.title,
          credits: transcript.cpeCredit,
          dateIssued: new Date(transcript.startDate),
          organization: null,
          participantName:
            loggedUser.firstName && loggedUser.lastName
              ? `${loggedUser.firstName} ${loggedUser.lastName}`
              : null,
          location: `${transcript.city?.trim()}, ${transcript.state?.trim()}, ${transcript.country?.trim()}`,
          deliveryMethod: transcript.deliveryMethod,
          studyFieldId,
          sponsorID: transcript.nasbaProviderId,
          stateRegistrationNumber: null,
          courseNumber,
          mediaId: null,
          userId: loggedUser.id,
        });

        const savedCert = await this.certificateRepository.save(certificate);

        if (toAddress) {
          const studyFieldName =
            studyFields.find((sf) => sf.id === studyFieldId)?.name ?? '';

          this.mintCertificateAsync(
            savedCert.id,
            toAddress,
            transcript.provider ?? '',
            savedCert.participantName ?? '',
            transcript.title,
            new Date(transcript.startDate),
            savedCert.location ?? '',
            transcript.deliveryMethod,
            transcript.cpeCredit,
            studyFieldName,
            transcript.nasbaProviderId ?? '',
          ).catch((error) => {
            this.logger.error(
              `Failed to mint society certificate (id=${savedCert.id}):`,
              error,
            );
          });
        }

        importedCount += 1;
      }
    }

    return { count: importedCount };
  }

  private async mintCertificateAsync(
    certificateId: number,
    toAddress: string,
    sponsorName: string,
    participantName: string,
    courseTitle: string,
    dateCompleted: Date,
    location: string,
    deliveryMethod: string,
    cpeCredit: number,
    fieldOfStudy: string,
    sponsorID: string,
  ): Promise<void> {
    try {
      const receipt = await this.web3Service.mintCertificate(
        toAddress,
        '',
        sponsorName,
        participantName,
        courseTitle,
        BigInt(dateCompleted.getTime()),
        location,
        deliveryMethod,
        BigInt(Math.round(cpeCredit * 100)),
        fieldOfStudy,
        sponsorID,
        '',
      );

      await this.certificateRepository.update(certificateId, {
        mintStatus: MintStatus.MINTED,
        transactionHash: receipt.hash,
      });

      this.logger.log(
        `Society certificate NFT minted (id=${certificateId}): ${receipt.hash}`,
      );
    } catch (error) {
      await this.certificateRepository.update(certificateId, {
        mintStatus: MintStatus.FAILED,
      });

      this.logger.error(
        `Failed to mint society certificate (id=${certificateId}):`,
        error,
      );
    }
  }
}
