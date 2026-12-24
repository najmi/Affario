import { randomBytes, scryptSync } from "crypto";
import { UnauthorizedException } from "@nestjs/common";
import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";
import { AuthService } from "../src/auth/auth.service";

const password = "Correct-Horse-9";

type Session = {
  id: string;
  principalType: string;
  principalId: string;
  refreshTokenHash: string;
  refreshTokenExpiresAt: Date;
  revokedAt: Date | null;
  rotatedFromSessionId?: string;
};

/** In-memory sessions with the conditional update semantics Postgres gives. */
function setup() {
  const salt = randomBytes(16).toString("hex");
  const admin = {
    id: "admin-1",
    email: "ops@affario.ly",
    name: "Ops",
    status: "active",
    roleId: "role-1",
    passwordHash: `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  };
  const sessions: Session[] = [];
  const matches = (session: Session, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, value]) => {
      const actual = session[key as keyof Session];
      if (value && typeof value === "object" && "in" in (value as object)) {
        return ((value as { in: unknown[] }).in).includes(actual);
      }
      return actual === value;
    });
  const prisma = {
    adminUser: {
      findUnique: jest.fn(async () => admin),
      findUniqueOrThrow: jest.fn(async () => admin),
      update: jest.fn(async () => admin),
    },
    role: {
      findUnique: jest.fn(async () => ({ id: "role-1", name: "super_admin", status: "active" })),
    },
    rolePermission: { findMany: jest.fn(async () => []) },
    permission: { findMany: jest.fn(async () => []) },
    userSession: {
      create: jest.fn(async ({ data }) => {
        const session = { id: `session-${sessions.length + 1}`, revokedAt: null, ...data };
        sessions.push(session);
        return session;
      }),
      update: jest.fn(async ({ where, data }) => {
        const session = sessions.find((s) => s.id === where.id)!;
        Object.assign(session, data);
        return session;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const session = sessions.find((s) => s.id === where.id);
        return session ? { ...session } : null;
      }),
      findFirst: jest.fn(async ({ where }) => sessions.find((s) => matches(s, where)) ?? null),
      findMany: jest.fn(async ({ where }) => sessions.filter((s) => matches(s, where))),
      updateMany: jest.fn(async ({ where, data }) => {
        const hits = sessions.filter((s) => matches(s, where));
        hits.forEach((s) => Object.assign(s, data));
        return { count: hits.length };
      }),
    },
  };
  const service = new AuthService(
    prisma as never,
    { get: jest.fn(() => undefined) } as never,
    new AbuseProtectionService(),
    { recordAuthEvent: jest.fn(async () => undefined) } as never,
  );
  return { service, sessions };
}

describe("refresh token rotation", () => {
  it("lets only one of several simultaneous refreshes with the same token succeed", async () => {
    const { service, sessions } = setup();
    const { refreshToken } = await service.login("ops@affario.ly", password, {});

    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => service.refresh(refreshToken, {})),
    );

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(
      results.filter((r) => r.status === "rejected" && r.reason instanceof UnauthorizedException),
    ).toHaveLength(7);
    expect(sessions.filter((s) => s.revokedAt === null)).toHaveLength(1);
  });

  it("refuses a just-used token without signing out the session that replaced it", async () => {
    const { service, sessions } = setup();
    const { refreshToken } = await service.login("ops@affario.ly", password, {});
    const rotated = await service.refresh(refreshToken, {});

    await expect(service.refresh(refreshToken, {})).rejects.toBeInstanceOf(UnauthorizedException);

    const live = sessions.filter((s) => s.revokedAt === null);
    expect(live).toHaveLength(1);
    await expect(service.refresh(rotated.refreshToken, {})).resolves.toMatchObject({
      accessToken: expect.any(String),
    });
  });

  it("signs out every later session when an old token is reused after the grace period", async () => {
    const { service, sessions } = setup();
    const { refreshToken: stolen } = await service.login("ops@affario.ly", password, {});
    const first = await service.refresh(stolen, {});
    const second = await service.refresh(first.refreshToken, {});

    // Age the first rotation past the grace period.
    sessions[0].revokedAt = new Date(Date.now() - 60_000);
    await expect(service.refresh(stolen, {})).rejects.toBeInstanceOf(UnauthorizedException);

    expect(sessions.filter((s) => s.revokedAt === null)).toHaveLength(0);
    await expect(service.refresh(second.refreshToken, {})).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
