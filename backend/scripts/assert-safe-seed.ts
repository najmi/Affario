import { ConfigModule } from '@nestjs/config';
import { assertSafeSeedEnvironment } from '../src/config/production-security';

// Match application .env loading before the legacy SQL seed command can run.
async function main(): Promise<void> {
  await ConfigModule.forRoot();
  assertSafeSeedEnvironment();
}

main().catch(() => {
  console.error('Refusing development SQL seed: environment must be development or test.');
  process.exitCode = 1;
});
