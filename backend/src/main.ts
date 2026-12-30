import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { mkdirSync } from 'fs';
import { static as serveStatic } from 'express';
import * as compression from 'compression';
import { AppModule } from './app.module';
import { configureCors } from './common/http/configure-cors';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { mediaRoot } from './media/media-root';
import { configureRuntimeSecurity } from './common/http/runtime-security';
import { createApiDocument } from './openapi';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  // JSON and form bodies are small text; images go through multipart uploads,
  // which have their own 3 MB limit. Larger bodies are refused with 413.
  app.useBodyParser('json', { limit: '64kb' });
  app.useBodyParser('urlencoded', { limit: '64kb', extended: true });
  const config = app.get(ConfigService);
  configureRuntimeSecurity(app, config);
  // JSON lists shrink to about a fifth when compressed, which matters on
  // Libyan mobile networks. Small replies (under 1 KB) are sent as they are.
  app.use(compression({ threshold: 1024 }));
  app.enableShutdownHooks();
  configureCors(app, config);

  const uploadsDirectory = mediaRoot(config.get<string>('media.uploadRoot'));
  mkdirSync(uploadsDirectory, { recursive: true });
  app.use('/uploads', serveStatic(uploadsDirectory, { index: false, fallthrough: false }));

  app.use(new RequestIdMiddleware(config).use);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  if (['development', 'test'].includes(config.get<string>('app.env') ?? '')) {
    SwaggerModule.setup('api/docs', app, createApiDocument(app));
  }

  const port = config.get<number>('app.port') ?? 3000;
  await app.listen(port);
}

void bootstrap();
