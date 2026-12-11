import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";

@Injectable()
export class AbuseProtectionService {
  private readonly failedLogins = new Map<
    string,
    { count: number; lockedUntil?: number }
  >();
  private suspiciousRefreshCount = 0;
  private readonly otpRequests = new Map<string, number[]>();
  private readonly globalOtpRequests = new Map<string, number[]>();
  private readonly storeSuggestions = new Map<string, number[]>();
  private readonly mediaUploads = new Map<string, number[]>();
  private readonly engagementEvents = new Map<string, number[]>();

  assertWithinLimit(): void {
    // Rate limit policies are documented; enforcement is scheduled for endpoint implementation.
  }

  async assertLoginAllowed(identifier: string): Promise<void> {
    const entry = this.failedLogins.get(identifier.toLowerCase());
    if (entry?.lockedUntil && entry.lockedUntil > Date.now()) {
      throw new UnauthorizedException();
    }
  }

  async recordFailedLogin(identifier: string): Promise<void> {
    const key = identifier.toLowerCase();
    const current = this.failedLogins.get(key) ?? { count: 0 };
    const count = current.count + 1;
    this.failedLogins.set(key, {
      count,
      lockedUntil: count >= 5 ? Date.now() + 1000 * 60 * 10 : undefined,
    });
  }

  async recordSuccessfulLogin(identifier: string): Promise<void> {
    this.failedLogins.delete(identifier.toLowerCase());
  }

  async recordSuspiciousRefresh(_requestId?: string): Promise<void> {
    this.suspiciousRefreshCount += 1;
  }

  assertOtpRequestAllowed(phone: string, ipAddress?: string): void {
    this.assertRollingLimit(
      `otp:phone:${phone}`,
      this.otpRequests,
      3,
      60 * 60 * 1000,
    );
    if (ipAddress) {
      this.assertRollingLimit(
        `otp:ip:${ipAddress}`,
        this.otpRequests,
        10,
        60 * 60 * 1000,
      );
    }
  }

  assertGlobalOtpDailyLimit(limit = 500): void {
    this.assertRollingLimit(
      "otp:global",
      this.globalOtpRequests,
      limit,
      24 * 60 * 60 * 1000,
    );
  }

  assertStoreSuggestionAllowed(userId: string): void {
    this.assertRollingLimit(
      `suggestion:user:${userId}`,
      this.storeSuggestions,
      10,
      24 * 60 * 60 * 1000,
    );
  }

  assertGuestStoreSuggestionAllowed(ipAddress?: string): void {
    this.assertRollingLimit(
      `suggestion:guest:ip:${ipAddress ?? "unknown"}`,
      this.storeSuggestions,
      5,
      15 * 60 * 1000,
    );
  }

  assertMediaUploadAllowed(userId: string, ipAddress?: string): void {
    this.assertRollingLimit(
      `media:user:${userId}`,
      this.mediaUploads,
      30,
      60 * 60 * 1000,
    );
    if (ipAddress) {
      this.assertRollingLimit(
        `media:ip:${ipAddress}`,
        this.mediaUploads,
        100,
        60 * 60 * 1000,
      );
    }
  }

  assertEngagementEventAllowed(
    eventType:
      | "offer-details-open"
      | "offer-impression"
      | "store-details-open"
      | "directions-click"
      | "search-zero-result",
    ipAddress?: string,
  ): void {
    const limit = eventType === "search-zero-result" ? 20 : eventType === "offer-impression" ? 240 : 60;
    this.assertRollingLimit(
      `engagement:${eventType}:ip:${ipAddress ?? "unknown"}`,
      this.engagementEvents,
      limit,
      15 * 60 * 1000,
    );
  }

  private assertRollingLimit(
    key: string,
    storage: Map<string, number[]>,
    limit: number,
    windowMs: number,
  ): void {
    const cutoff = Date.now() - windowMs;
    const attempts = (storage.get(key) ?? []).filter(
      (timestamp) => timestamp >= cutoff,
    );
    if (attempts.length >= limit) {
      throw new HttpException(
        "Rate limit exceeded",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    attempts.push(Date.now());
    storage.set(key, attempts);
  }
}
