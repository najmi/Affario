import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { createApiDocument } from './openapi';

// No listen/init: exporting controller metadata must not connect to the database.
async function exportDocument() {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    process.stdout.write(JSON.stringify(createApiDocument(app), null, 2) + '\n');
  } finally {
    await app.close();
  }
}
void exportDocument().catch(() => { process.stderr.write('OpenAPI export failed.\n'); process.exitCode = 1; });
