import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from '../entities/media.entity';
import { FileService } from 'src/integrations/file/services/file.service';
import { getMediaTypeByExtension } from 'src/common/utils/file';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly fileService: FileService,
  ) {}

  async create(file: Express.Multer.File, folder: string): Promise<Media> {
    const url = await this.fileService.uploadFile(file, folder);

    if (!url) {
      throw new BadRequestException('Failed to upload file');
    }

    const media = this.mediaRepository.create({
      url,
      type: getMediaTypeByExtension(file.originalname),
      name: file.originalname,
    });

    const savedMedia = await this.mediaRepository.save(media);
    this.logger.log(`Media created with id: ${savedMedia.id}`);

    return savedMedia;
  }

  async delete(id: number): Promise<void> {
    const media = await this.mediaRepository.findOne({ where: { id } });

    if (!media) {
      throw new NotFoundException(`Media with id ${id} not found`);
    }

    try {
      // Delete file from storage
      await this.fileService.deleteFile(media.url);
    } catch (error) {
      this.logger.warn(
        `Failed to delete file from storage: ${media.url}`,
        error,
      );
      // Continue with database deletion even if file deletion fails
    }

    await this.mediaRepository.remove(media);
    this.logger.log(`Media deleted with id: ${id}`);
  }
}
