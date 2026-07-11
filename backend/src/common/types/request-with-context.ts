import { Request } from 'express';
import { AuthPrincipal } from './auth-principal';

export interface RequestWithContext extends Request {
  requestId?: string;
  user?: AuthPrincipal;
}
