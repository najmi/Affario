import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { AdminUsersService } from "../src/admin/admin-users/admin-users.service";
import { generateTemporaryPassword, hashPassword, verifyPassword } from "../src/auth/password";
import { AuthPrincipal } from "../src/common/types/auth-principal";

type Admin = { id: string; email: string; name: string; roleId: string; status: string; passwordHash: string; lastLoginAt: null; createdAt: Date };
type Session = { id: string; principalType: string; principalId: string; revokedAt: Date | null };

const roles = [
  { id: "r-super", name: "super_admin", displayName: "Super Admin", status: "active" },
  { id: "r-ops", name: "operations_manager", displayName: "Operations Manager", status: "active" },
  { id: "r-review", name: "content_reviewer", displayName: "Content Reviewer", status: "active" },
  { id: "r-merchant", name: "merchant_owner", displayName: "Merchant Owner", status: "active" },
];

async function setup(extraAdmins: Array<Partial<Admin>> = []) {
  const hash = await hashPassword("Current-Password-1");
  const admins: Admin[] = [
    { id: "a-super", email: "super@affario.ly", name: "Super", roleId: "r-super", status: "active", passwordHash: hash, lastLoginAt: null, createdAt: new Date(1) },
    { id: "a-ops", email: "ops@affario.ly", name: "Ops", roleId: "r-ops", status: "active", passwordHash: hash, lastLoginAt: null, createdAt: new Date(2) },
    { id: "a-review", email: "review@affario.ly", name: "Reviewer", roleId: "r-review", status: "active", passwordHash: hash, lastLoginAt: null, createdAt: new Date(3) },
    ...extraAdmins.map((admin, index) => ({ ...admins0(), ...admin, id: admin.id ?? `a-extra-${index}` })),
  ];
  function admins0(): Admin {
    return { id: "", email: "", name: "x", roleId: "r-review", status: "active", passwordHash: hash, lastLoginAt: null, createdAt: new Date(9) };
  }
  const sessions: Session[] = [
    { id: "s-review-1", principalType: "admin", principalId: "a-review", revokedAt: null },
    { id: "s-review-2", principalType: "admin", principalId: "a-review", revokedAt: null },
    { id: "s-ops-1", principalType: "admin", principalId: "a-ops", revokedAt: null },
    { id: "s-ops-2", principalType: "admin", principalId: "a-ops", revokedAt: null },
  ];
  const audit: Array<Record<string, unknown>> = [];
  const prisma = {
    adminUser: {
      findMany: jest.fn(async () => admins),
      findUnique: jest.fn(async ({ where }) => admins.find((a) => a.id === where.id || a.email === where.email) ?? null),
      count: jest.fn(async ({ where }) => admins.filter((a) => a.roleId === where.roleId && a.status === where.status && a.id !== where.id.not).length),
      create: jest.fn(async ({ data }) => {
        const admin = { id: `a-new-${admins.length}`, lastLoginAt: null, createdAt: new Date(), ...data } as Admin;
        admins.push(admin);
        return admin;
      }),
      update: jest.fn(async ({ where, data }) => {
        const admin = admins.find((a) => a.id === where.id)!;
        for (const [key, value] of Object.entries(data)) if (value !== undefined) (admin as never as Record<string, unknown>)[key] = value;
        return admin;
      }),
    },
    role: {
      findMany: jest.fn(async () => roles),
      findUnique: jest.fn(async ({ where }) => roles.find((r) => r.id === where.id || r.name === where.name) ?? null),
    },
    userSession: {
      updateMany: jest.fn(async ({ where }) => {
        for (const s of sessions) {
          if (s.principalId === where.principalId && !s.revokedAt && (!where.id || s.id !== where.id.not)) s.revokedAt = new Date();
        }
        return { count: 0 };
      }),
    },
  };
  const auditLogs = { recordAdminAction: jest.fn(async (event) => { audit.push(event); }) };
  const service = new AdminUsersService(prisma as never, auditLogs as never);
  return { service, admins, sessions, audit };
}

const actor = (id: string, role: string, sessionId?: string) =>
  ({ id, role, type: "admin", permissions: [], sessionId }) as unknown as AuthPrincipal;
const superAdmin = actor("a-super", "super_admin");
const opsManager = actor("a-ops", "operations_manager", "s-ops-1");

describe("password helpers", () => {
  it("round-trips a hash and rejects a wrong password", async () => {
    const stored = await hashPassword("Some-Long-Password");
    await expect(verifyPassword("Some-Long-Password", stored)).resolves.toBe(true);
    await expect(verifyPassword("some-long-password", stored)).resolves.toBe(false);
    await expect(verifyPassword("x", "garbage")).resolves.toBe(false);
  });

  it("generates readable 20-character temporary passwords without look-alike characters", () => {
    const passwords = new Set(Array.from({ length: 50 }, generateTemporaryPassword));
    expect(passwords.size).toBe(50);
    for (const password of passwords) {
      expect(password).toMatch(/^[A-HJ-NP-Za-km-z2-9]{5}(-[A-HJ-NP-Za-km-z2-9]{5}){3}$/);
    }
  });
});

describe("admin user management", () => {
  it("creates an admin with a one-time password that actually works, and audits it without the password", async () => {
    const { service, admins, audit } = await setup();
    const result = await service.create(superAdmin, { email: "new@affario.ly", name: "New", roleName: "content_reviewer" }, {});
    expect(result.admin).toMatchObject({ email: "new@affario.ly", status: "active", role: { name: "content_reviewer" } });
    const stored = admins.find((a) => a.email === "new@affario.ly")!;
    await expect(verifyPassword(result.temporaryPassword, stored.passwordHash)).resolves.toBe(true);
    expect(audit[0]).toMatchObject({ action: "admin_user_created", entityType: "admin_user" });
    expect(JSON.stringify(audit)).not.toContain(result.temporaryPassword);
  });

  it("refuses a duplicate email", async () => {
    const { service } = await setup();
    await expect(service.create(superAdmin, { email: "ops@affario.ly", name: "Dup", roleName: "content_reviewer" }, {}))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it("refuses merchant and app-user roles for admin accounts", async () => {
    const { service } = await setup();
    await expect(service.create(superAdmin, { email: "m@affario.ly", name: "M", roleName: "merchant_owner" }, {}))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(service.assignableRoles()).resolves.not.toContainEqual(expect.objectContaining({ name: "merchant_owner" }));
  });

  it("lets only a super admin create a super admin", async () => {
    const { service } = await setup();
    await expect(service.create(opsManager, { email: "s2@affario.ly", name: "S2", roleName: "super_admin" }, {}))
      .rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.create(superAdmin, { email: "s2@affario.ly", name: "S2", roleName: "super_admin" }, {}))
      .resolves.toMatchObject({ admin: { role: { name: "super_admin" } } });
  });

  it("stops anyone changing their own role or status", async () => {
    const { service } = await setup();
    await expect(service.update(opsManager, "a-ops", { status: "disabled" }, {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(opsManager, "a-ops", { roleName: "content_reviewer" }, {})).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(opsManager, "a-ops", { name: "Ops Renamed" }, {})).resolves.toMatchObject({ name: "Ops Renamed" });
  });

  it("never lets the last active super admin be disabled or demoted", async () => {
    const { service } = await setup([{ id: "a-super-2", email: "s2@affario.ly", roleId: "r-super" }]);
    const other = actor("a-super-2", "super_admin");
    await expect(service.update(other, "a-super", { status: "disabled" }, {})).resolves.toMatchObject({ status: "disabled" });
    // a-super-2 is now the only active super admin; a third super admin can't remove it either.
    const { service: single } = await setup();
    await expect(single.update(actor("a-x", "super_admin"), "a-super", { roleName: "operations_manager" }, {}))
      .rejects.toThrow("At least one active super admin must remain.");
  });

  it("keeps operations managers away from super admin accounts", async () => {
    const { service } = await setup();
    await expect(service.update(opsManager, "a-super", { status: "disabled" }, {})).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.resetPassword(opsManager, "a-super", {})).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("ends every session of a disabled admin and records old and new values", async () => {
    const { service, sessions, audit } = await setup();
    await service.update(opsManager, "a-review", { status: "disabled" }, {});
    expect(sessions.filter((s) => s.principalId === "a-review").every((s) => s.revokedAt)).toBe(true);
    expect(audit.at(-1)).toMatchObject({
      action: "admin_user_updated",
      oldValue: { status: "active" },
      newValue: { status: "disabled" },
    });
  });

  it("resets another admin's password, ends their sessions, and never logs the password", async () => {
    const { service, admins, sessions, audit } = await setup();
    const { temporaryPassword } = await service.resetPassword(opsManager, "a-review", {});
    await expect(verifyPassword(temporaryPassword, admins.find((a) => a.id === "a-review")!.passwordHash)).resolves.toBe(true);
    expect(sessions.filter((s) => s.principalId === "a-review").every((s) => s.revokedAt)).toBe(true);
    expect(JSON.stringify(audit)).not.toContain(temporaryPassword);
    await expect(service.resetPassword(opsManager, "a-ops", {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it("changes your own password only with the current one, keeping this session and ending the others", async () => {
    const { service, admins, sessions } = await setup();
    await expect(service.changeOwnPassword(opsManager, { currentPassword: "wrong", newPassword: "A-New-Password-2" }, {}))
      .rejects.toBeInstanceOf(UnauthorizedException);
    await service.changeOwnPassword(opsManager, { currentPassword: "Current-Password-1", newPassword: "A-New-Password-2" }, {});
    await expect(verifyPassword("A-New-Password-2", admins.find((a) => a.id === "a-ops")!.passwordHash)).resolves.toBe(true);
    expect(sessions.find((s) => s.id === "s-ops-1")!.revokedAt).toBeNull();
    expect(sessions.find((s) => s.id === "s-ops-2")!.revokedAt).not.toBeNull();
  });
});
