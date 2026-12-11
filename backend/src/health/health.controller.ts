import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Public } from '../common/decorators/public.decorator';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma?: PrismaService) {}

  @Get('live')
  live() { return this.getHealth(); }

  @Get('ready')
  async ready() {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!this.prisma) throw new Error('Database unavailable');
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Readiness timeout')), 3000);
        }),
      ]);
      return { status: 'ready' };
    } catch {
      throw new ServiceUnavailableException('Service is not ready.');
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'Affario Backend',
    };
  }
}
