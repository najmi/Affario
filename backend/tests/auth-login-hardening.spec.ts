import { randomBytes, scryptSync } from "crypto";
import { UnauthorizedException } from "@nestjs/common";
import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";
import { AuthService } from "../src/auth/auth.service";

const DAY = 24 * 60 * 60 * 1000;
const password = "Correct-Horse-9";

function hash(value: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(value, salt, 64).toString("hex")}`;
}

function setup(options: { adminStatus?: string; merchant?: boolean } = {}) {
  const admin = {
    id: "admin-1",
    email: "ops@affario.ly",
    name: "Ops",
    status: options.adminStatus ?? "active",
    roleId: "role-1",
    passwordHash: hash(password),
  };
  const merchant = {
    id: "merchant-1",
    email: "owner@shop.ly",
    phone: "0911111111",
    name: "Owner",
    status: "active",
    passwordHash: hash(password),
  };
  const sessions: Array<Record<string, unknown>> = [];
  const prisma = {
    adminUser: {
      findUnique: jest.fn(async ({ where }) =>
        where.email === admin.email || where.id === admin.id ? admin : null,
      ),
      findUniqueOrThrow: jest.fn(async () => admin),
      update: jest.fn(async () => admin),
    },
    merchantUser: {
      findFirst: jest.fn(async ({ where }) =>
        options.merchant && where.OR.some((c: Record<string, string>) => c.email === merchant.email)
          ? merchant
          : null,
      ),
      findUnique: jest.fn(async () => merchant),
      findUniqueOrThrow: jest.fn(async () => merchant),
      update: jest.fn(async () => merchant),
    },
    merchantUserStore: { findFirst: jest.fn(async () => ({ role: "owner" })) },
    role: {
      findUnique: jest.fn(async () => ({ id: "role-1", name: "super_admin", status: "active" })),
    },
    rolePermission: { findMany: jest.fn(async () => []) },
    permission: { findMany: jest.fn(async () => []) },
    userSession: {
      create: jest.fn(async ({ data }) => {
        const session = { id: `session-${sessions.length + 1}`, ...data };
        sessions.push(session);
        return session;
      }),
      update: jest.fn(async () => undefined),
    },
  };
  const config = { get: jest.fn(() => undefined) };
  const auditLogs = { recordAuthEvent: jest.fn(async () => undefined) };
  const service = new AuthService(
    prisma as never,
    config as never,
    new AbuseProtectionService(),
    auditLogs as never,
  );
  return { service, prisma, sessions };
}

describe("login hardening", () => {
  it("signs in an active admin with the right password", async () => {
    const { service } = setup();
    await expect(service.login("ops@affario.ly", password, {})).resolves.toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it("refuses a wrong password", async () => {
    const { service } = setup();
    await expect(service.login("ops@affario.ly", "wrong", {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("refuses a disabled admin even with the right password, without a different error", async () => {
    const { service } = setup({ adminStatus: "disabled" });
    await expect(service.login("ops@affario.ly", password, {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("hashes against a dummy value when the identifier matches no account", async () => {
    const { service } = setup();
    const started = process.hrtime.bigint();
    await expect(service.login("nobody@example.com", password, {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
    // scrypt with default cost takes several milliseconds; skipping it takes ~0.
    expect(elapsedMs).toBeGreaterThan(5);
  });

  it("gives panel sessions a 14-day refresh lifetime", async () => {
    const { service, sessions } = setup({ merchant: true });
    const before = Date.now();
    await service.login("owner@shop.ly", password, {});
    const expires = (sessions[0].refreshTokenExpiresAt as Date).getTime();
    expect(expires - before).toBeGreaterThanOrEqual(14 * DAY - 1000);
    expect(expires - before).toBeLessThanOrEqual(14 * DAY + 1000);
  });

  it("keeps app users signed in for 90 days", async () => {
    const { service, sessions, prisma } = setup();
    Object.assign(prisma, {
      user: { findUnique: jest.fn(async () => ({ id: "user-1", phone: "+218911111111", status: "active" })) },
    });
    const before = Date.now();
    await service.createUserTokens("user-1", {});
    const expires = (sessions[0].refreshTokenExpiresAt as Date).getTime();
    expect(expires - before).toBeGreaterThanOrEqual(90 * DAY - 1000);
  });
});
