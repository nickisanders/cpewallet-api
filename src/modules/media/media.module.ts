import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaService } from './services/media.service';
import { Media } from './entities/media.entity';
import { FileModule } from 'src/integrations/file/file.module';

@Module({
  imports: [TypeOrmModule.forFeature([Media]), FileModule],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
