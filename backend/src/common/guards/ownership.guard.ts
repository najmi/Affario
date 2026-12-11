import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';

@Injectable()
export class OwnershipGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    // Ownership is resource-specific and enforced by service queries scoped to
    // the active merchant assignment. This legacy guard must never grant access.
    throw new ForbiddenException();
  }
}
