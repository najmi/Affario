import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";

describe("engagement rate limits", () => {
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
});
