/**
 * Creates the first super admin on a fresh server (or another one later).
 *
 *   npm run admin:create -- --email ops@affario.ly --name "Najem Farhat"
 *
 * Prints a one-time temporary password; sign in with it and change it under
 * "my account" right away. Refuses to touch an existing account. Works in
 * every environment, including production: this is the supported way to
 * provision admins there (the development seed never runs in production).
 */
import { PrismaClient } from '@prisma/client';
import { generateTemporaryPassword, hashPassword } from '../auth/password';

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1]?.trim() : undefined;
}

async function main(): Promise<void> {
  const email = argument('email')?.toLowerCase();
  const name = argument('name');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length < 2) {
    console.error('Usage: npm run admin:create -- --email <email> --name "<full name>"');
    process.exitCode = 2;
    return;
  }

  const prisma = new PrismaClient();
  try {
    const role = await prisma.role.findUnique({ where: { name: 'super_admin' } });
    if (!role) {
      console.error('The super_admin role is missing. Run "npm run prisma:deploy" first.');
      process.exitCode = 1;
      return;
    }
    if (await prisma.adminUser.findUnique({ where: { email } })) {
      console.error(`An admin with email ${email} already exists. Nothing was changed.`);
      process.exitCode = 1;
      return;
    }

    const temporaryPassword = generateTemporaryPassword();
    const admin = await prisma.adminUser.create({
      data: {
        email,
        name,
        roleId: role.id,
        status: 'active',
        passwordHash: await hashPassword(temporaryPassword),
      },
    });
    await prisma.auditLog.create({
      data: {
        adminUserId: null,
        role: 'system',
        action: 'admin_user_created',
        entityType: 'admin_user',
        entityId: admin.id,
        newValue: { email, name, role: 'super_admin', via: 'cli' },
        requestId: 'cli_admin_create',
      },
    });

    console.log(`Created super admin ${email}.`);
    console.log(`Temporary password (shown once): ${temporaryPassword}`);
    console.log('Sign in to the Admin Panel and change it under "my account" now.');
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
