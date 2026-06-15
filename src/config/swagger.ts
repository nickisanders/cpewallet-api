import { DocumentBuilder } from '@nestjs/swagger';
import { AppConfiguration } from 'src/config/interfaces/config.interface';

export default class SwaggerConfig {
  static getSwaggerConfig(config: AppConfiguration | undefined) {
    return new DocumentBuilder()
      .setTitle(config?.name || 'Pandodev API')
      .setDescription('NestJS API Boilerplate')
      .setVersion(config?.version || '1.0')
      .addTag('Pandodev tag')
      .build();
  }
}
