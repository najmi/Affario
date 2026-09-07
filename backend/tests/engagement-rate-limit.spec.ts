import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";

describe("engagement rate limits", () => {
  it("keeps bounded event types in independent per-IP buckets", () => {
    const service = new AbuseProtectionService();

    for (let index = 0; index < 60; index += 1) {
      service.assertEngagementEventAllowed("offer-details-open", "127.0.0.1");
    }

    expect(() =>
      service.assertEngagementEventAllowed("directions-click", "127.0.0.1"),
    ).not.toThrow();
    expect(() =>
      service.assertEngagementEventAllowed("search-zero-result", "127.0.0.1"),
    ).not.toThrow();
    expect(() =>
      service.assertEngagementEventAllowed("offer-details-open", "127.0.0.1"),
    ).toThrow();
  });
});
