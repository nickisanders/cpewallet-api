import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { StudyFieldService } from 'src/modules/study-field/services/study-field.service';
import { AnthropicConfiguration } from 'src/config/interfaces/config.interface';

export interface ParsedCertificate {
  title: string | null;
  credits: string | null;
  organization: string | null;
  dateIssued: string | null;
  participantName: string | null;
  location: string | null;
  deliveryMethod: string | null;
  studyFieldId: number | null;
  sponsorID: string | null;
  stateRegistrationNumber: string | null;
}

@Injectable()
export class CertificateParserService {
  private readonly logger = new Logger(CertificateParserService.name);
  private readonly client: Anthropic;

  constructor(
    private readonly configService: ConfigService,
    private readonly studyFieldService: StudyFieldService,
  ) {
    const config =
      this.configService.get<AnthropicConfiguration>('anthropic');
    this.client = new Anthropic({ apiKey: config?.apiKey });
  }

  async parse(file: Express.Multer.File): Promise<ParsedCertificate> {
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are supported');
    }

    const studyFields = await this.studyFieldService.findAllForSync();

    const studyFieldList = studyFields
      .map((sf) => `- id: ${sf.id}, name: "${sf.name}"`)
      .join('\n');

    const message = await this.client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: file.buffer.toString('base64'),
              },
            },
            {
              type: 'text',
              text: `Extract CPE certificate information from the attached certificate document. Return ONLY a JSON object with these fields:

- title: the course or program title
- credits: CPE credits earned (as a string number, e.g. "2.0")
- organization: the sponsoring organization or provider name
- dateIssued: the completion or issue date in YYYY-MM-DD format
- participantName: the name of the person who earned the certificate
- location: in "City, State, Country" format if available
- deliveryMethod: one of "Group Live", "Group Internet Based", "Self Study", "Nano Learning", or "Blended Learning"
- studyFieldId: match the subject to one of these study fields and return the id:
${studyFieldList}
- sponsorID: the NASBA sponsor/provider ID number if listed
- stateRegistrationNumber: state registration number if listed

For any field you cannot determine from the document, use null.`,
            },
          ],
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new BadRequestException('Failed to parse certificate');
    }

    try {
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      const parsed = JSON.parse(jsonMatch[0]);

      return {
        title: parsed.title ?? null,
        credits: parsed.credits ?? null,
        organization: parsed.organization ?? null,
        dateIssued: parsed.dateIssued ?? null,
        participantName: parsed.participantName ?? null,
        location: parsed.location ?? null,
        deliveryMethod: parsed.deliveryMethod ?? null,
        studyFieldId: parsed.studyFieldId ?? null,
        sponsorID: parsed.sponsorID ?? null,
        stateRegistrationNumber: parsed.stateRegistrationNumber ?? null,
      };
    } catch (error) {
      this.logger.error('Failed to parse LLM response', error);
      throw new BadRequestException('Failed to parse certificate data');
    }
  }
}
