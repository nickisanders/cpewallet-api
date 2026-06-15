import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfiguration } from './config/interfaces/config.interface';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule } from '@nestjs/swagger';
import SwaggerConfig from './config/swagger';
import { Logger, ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: true,
  });

  /*
   * Configuration Service (environment variables)
   * https://docs.nestjs.com/techniques/configuration#using-in-the-maints
   */
  const configService = app.get(ConfigService);
  const appConfig: AppConfiguration | undefined = configService.get('app');
  const logger = new Logger(`${appConfig?.name} - Main`);

  /*
   * Cors Configuration
   * https://docs.nestjs.com/security/cors
   */
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  app.enableCors({
    origin: appConfig?.corsOrigins,
    methods: appConfig?.corsMethods,
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  /*
   * Swagger Configuration
   * https://docs.nestjs.com/openapi/introduction
   */
  const swaggerDocument = SwaggerModule.createDocument(
    app,
    SwaggerConfig.getSwaggerConfig(appConfig),
  );
  SwaggerModule.setup('api', app, swaggerDocument);

  await app.listen(process.env.APP_PORT ?? 3100);
  logger.log(
    `${appConfig?.name} started on ${appConfig?.hostName}:${appConfig?.port}`,
  );
}

bootstrap();
