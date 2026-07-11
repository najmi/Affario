import { HealthController } from '../src/health/health.controller';

describe('HealthController', () => {
  it('returns the backend health payload', () => {
    const controller = new HealthController();

    expect(controller.getHealth()).toEqual({
      status: 'ok',
      service: 'Affario Backend',
    });
  });
});
