import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SWAGGER_ACCESS_TOKEN } from './common/constants/swagger.constants';

export function createApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Affario Backend API')
    .setDescription('Generated from current controllers. Bearer authorization and roles are enforced by the API.')
    .setVersion('0.1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, SWAGGER_ACCESS_TOKEN)
    .build();
  return SwaggerModule.createDocument(app, config);
}
