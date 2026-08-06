import { isAbsolute, join, resolve } from 'path';

export function mediaRoot(configuredRoot?: string): string {
  const value = configuredRoot?.trim();
  return value ? (isAbsolute(value) ? resolve(value) : resolve(process.cwd(), value)) : join(process.cwd(), 'uploads');
}
