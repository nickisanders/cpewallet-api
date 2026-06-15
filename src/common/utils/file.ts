import { MediaType } from 'src/modules/media/enums/media-type.enum';

export function getMediaTypeByExtension(fileName: string): MediaType {
  const fileExtension = fileName.split('.').pop()?.toLowerCase();

  switch (fileExtension) {
    case 'mp3':
    case 'wav':
    case 'ogg':
      return MediaType.AUDIO;
    case 'doc':
    case 'docx':
    case 'pdf':
      return MediaType.DOCUMENT;
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
      return MediaType.IMAGE;
    case 'mp4':
    case 'avi':
    case 'mkv':
      return MediaType.VIDEO;
    default:
      return MediaType.DOCUMENT;
  }
}
