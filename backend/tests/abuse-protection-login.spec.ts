import { UnauthorizedException } from "@nestjs/common";
import {
  AbuseProtectionService,
  LOGIN_LIMITS,
} from "../src/abuse-protection/abuse-protection.service";
import { InMemoryRateLimitStore } from "../src/abuse-protection/rate-limit-store";

const owner = "merchant.owner@affario.local";
const ownerIp = "198.51.100.7";
const attackerIp = "203.0.113.66";

async function fail(service: AbuseProtectionService, identifier: string, ip: string, times: number) {
  for (let i = 0; i < times; i += 1) await service.recordFailedLogin(identifier, ip);
}

describe("login lockout", () => {
  it("locks a stranger guessing passwords without locking out the real owner", async () => {
    const service = new AbuseProtectionService();
    await fail(service, owner, attackerIp, LOGIN_LIMITS.pair.max);

    await expect(service.assertLoginAllowed(owner, attackerIp)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.assertLoginAllowed(owner, ownerIp)).resolves.toBeUndefined();
  });

  it("allows attempts below the per-account-and-IP threshold", async () => {
    const service = new AbuseProtectionService();
    await fail(service, owner, ownerIp, LOGIN_LIMITS.pair.max - 1);
    await expect(service.assertLoginAllowed(owner, ownerIp)).resolves.toBeUndefined();
  });

  it("treats identifiers case-insensitively", async () => {
    const service = new AbuseProtectionService();
    await fail(service, owner.toUpperCase(), attackerIp, LOGIN_LIMITS.pair.max);
    await expect(service.assertLoginAllowed(owner, attackerIp)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("clears the account-and-IP counter after a successful login", async () => {
    const service = new AbuseProtectionService();
    await fail(service, owner, ownerIp, LOGIN_LIMITS.pair.max - 1);
    await service.recordSuccessfulLogin(owner, ownerIp);
    await fail(service, owner, ownerIp, LOGIN_LIMITS.pair.max - 1);
    await expect(service.assertLoginAllowed(owner, ownerIp)).resolves.toBeUndefined();
  });

  it("stops one IP from trying many different accounts", async () => {
    const service = new AbuseProtectionService();
    for (let i = 0; i < LOGIN_LIMITS.ip.max; i += 1) {
      await service.recordFailedLogin(`guess${i}@example.com`, attackerIp);
    }
    await expect(
      service.assertLoginAllowed("someone.new@example.com", attackerIp),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.assertLoginAllowed(owner, ownerIp)).resolves.toBeUndefined();
  });

  it("puts a ceiling on one account being guessed from many IPs", async () => {
    const service = new AbuseProtectionService();
    for (let i = 0; i < LOGIN_LIMITS.account.max; i += 1) {
      await service.recordFailedLogin(owner, `10.0.${Math.floor(i / 250)}.${i % 250}`);
    }
    await expect(service.assertLoginAllowed(owner, ownerIp)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("keeps counts in the injected store so they survive a new service instance", async () => {
    const store = new InMemoryRateLimitStore();
    await fail(new AbuseProtectionService(store), owner, attackerIp, LOGIN_LIMITS.pair.max);
    await expect(
      new AbuseProtectionService(store).assertLoginAllowed(owner, attackerIp),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe("sliding-window store", () => {
  const minute = 60_000;

  it("does not reset all at once on a window boundary", async () => {
    const store = new InMemoryRateLimitStore();
    const windowStart = 100 * minute;
    for (let i = 0; i < 10; i += 1) await store.hit("k", minute, windowStart + 50_000);
    // 1 second into the next window, ~98% of the previous window still counts.
    await expect(store.peek("k", minute, windowStart + minute + 1_000)).resolves.toBe(9);
    // Two windows later, nothing is left.
    await expect(store.peek("k", minute, windowStart + 3 * minute)).resolves.toBe(0);
  });

  it("forgets a key on clear", async () => {
    const store = new InMemoryRateLimitStore();
    await store.hit("k", minute, 0);
    await store.clear("k");
    await expect(store.peek("k", minute, 0)).resolves.toBe(0);
  });
});
