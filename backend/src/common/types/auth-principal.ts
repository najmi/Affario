export type PrincipalType = 'admin' | 'merchant' | 'user';

export interface AuthPrincipal {
  id: string;
  type: PrincipalType;
  email?: string | null;
  phone?: string | null;
  name?: string | null;
  role: string;
  permissions: string[];
  sessionId?: string;
}
