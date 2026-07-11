import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from '../src/common/guards/permissions.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';

function contextWithUser(user: unknown): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RBAC guards', () => {
  it('role guard denies unauthorized role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(contextWithUser({ role: 'merchant_owner' }))).toThrow(
      ForbiddenException,
    );
  });

  it('permission guard denies missing permission', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['view_audit_logs']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(() => guard.canActivate(contextWithUser({ permissions: [] }))).toThrow(
      ForbiddenException,
    );
  });
});
