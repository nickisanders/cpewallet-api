import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';
import * as crypto from 'crypto';
import * as mime from 'mime-types';
import { DigitalOceanConfiguration } from 'src/config/interfaces/config.interface';

@Injectable()
export class FileService {
  private S3: AWS.S3;
  private digitalOceanConfig: DigitalOceanConfiguration;
  private logger = new Logger('FileService');

  constructor(private configService: ConfigService) {
    this.digitalOceanConfig = this.configService.get<DigitalOceanConfiguration>(
      'digitalOcean',
    ) as DigitalOceanConfiguration;
    this.initStorage();
  }

  private initStorage() {
    const spacesEndpoint = new AWS.Endpoint(
      this.digitalOceanConfig.spacesEndpoint,
    );
    this.S3 = new AWS.S3({
      endpoint: spacesEndpoint,
      accessKeyId: this.digitalOceanConfig.key,
      secretAccessKey: this.digitalOceanConfig.secret,
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    folder: string,
  ): Promise<string | undefined> {
    const { filenameWithPath } = await this.uploadFileToS3(file, folder);
    const { bucket, spacesEndpoint } = this.digitalOceanConfig;
    const url = `https://${bucket}.${spacesEndpoint}/${filenameWithPath}`;
    this.logger.log('Upload file', url);
    return url;
  }

  async deleteFile(url: string): Promise<string | undefined> {
    const { bucket, spacesEndpoint } = this.digitalOceanConfig;

    const filePath = url.replace(`https://${bucket}.${spacesEndpoint}/`, '');

    this.logger.log('Deleted file', filePath);
    await this.S3.deleteObject({
      Key: filePath,
      Bucket: this.digitalOceanConfig.bucket,
    }).promise();
    return 'OK';
  }

  private async uploadFileToS3(file: Express.Multer.File, folder: string) {
    const ext = file.originalname.split('.');
    const rand = crypto.randomBytes(3).toString('hex');

    const filename = `${rand}${Date.now()}.${ext[ext.length - 1]}`;
    const KEY = `${this.digitalOceanConfig.rootFolder}/${folder ? `${folder}/` : ''}${filename}`;
    const contentType =
      mime.lookup(file.originalname) || 'application/octet-stream';
    await this.S3.upload({
      Bucket: this.digitalOceanConfig.bucket,
      Key: KEY,
      Body: file.buffer,
      ContentType: contentType,
      ACL: 'public-read',
    }).promise();

    return {
      filename,
      filenameWithPath: KEY,
      mimetype: contentType,
    };
  }
}
