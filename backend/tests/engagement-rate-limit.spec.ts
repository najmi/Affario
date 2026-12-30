import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";

describe("engagement rate limits", () => {
  // Limits use 15-minute windows. Filling a ceiling takes many calls; on a
  // slow CI runner a test crossed a window boundary and the estimated count
  // fell just under the limit. A frozen clock keeps every call in one window.
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-06-01T10:01:00Z"), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("keeps bounded event types in independent per-IP buckets", async () => {
    const service = new AbuseProtectionService();

    for (let index = 0; index < 600; index += 1) {
      await service.assertEngagementEventAllowed("offer-details-open", "127.0.0.1", `offer-${index}`);
    }

    await expect(
      service.assertEngagementEventAllowed("directions-click", "127.0.0.1"),
    ).resolves.toBeUndefined();
    await expect(
      service.assertEngagementEventAllowed("search-zero-result", "127.0.0.1"),
    ).resolves.toBeUndefined();
    await expect(
      service.assertEngagementEventAllowed("offer-details-open", "127.0.0.1", "offer-new"),
    ).rejects.toThrow();
  });

  it("counts app sessions separately when many people share one address", async () => {
    const service = new AbuseProtectionService();
    const sessionA = "6f1c2b3a-1d2e-4f50-9a1b-2c3d4e5f6a7b";
    const sessionB = "7a2d3c4b-2e3f-4a61-8b2c-3d4e5f6a7b8c";

    for (let index = 0; index < 600; index += 1) {
      await service.assertEngagementEventAllowed("offer-details-open", "10.0.0.1", `offer-${index}`, sessionA);
    }

    // The same session is now limited, but another person behind the same
    // mobile network address is not.
    await expect(
      service.assertEngagementEventAllowed("offer-details-open", "10.0.0.1", "offer-x", sessionA),
    ).rejects.toThrow();
    await expect(
      service.assertEngagementEventAllowed("offer-details-open", "10.0.0.1", "offer-x", sessionB),
    ).resolves.toBeUndefined();
  });

  it("still caps one address when session ids are rotated", async () => {
    const service = new AbuseProtectionService();
    const session = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

    // 25 sessions × 600 events fill the address ceiling.
    for (let s = 0; s < 25; s += 1) {
      for (let index = 0; index < 600; index += 1) {
        await service.assertEngagementEventAllowed("offer-details-open", "10.0.0.2", `o-${s}-${index}`, session(s));
      }
    }
    await expect(
      service.assertEngagementEventAllowed("offer-details-open", "10.0.0.2", "o-new", session(999)),
    ).rejects.toThrow();
  });

  it("ignores a malformed session id and falls back to the address", async () => {
    const service = new AbuseProtectionService();

    for (let index = 0; index < 600; index += 1) {
      await service.assertEngagementEventAllowed("offer-details-open", "10.0.0.3", `offer-${index}`, "not-a-uuid");
    }
    await expect(
      service.assertEngagementEventAllowed("offer-details-open", "10.0.0.3", "offer-x"),
    ).rejects.toThrow();
  });
});
