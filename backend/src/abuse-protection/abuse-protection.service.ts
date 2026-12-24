import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import {
  InMemoryRateLimitStore,
  RATE_LIMIT_STORE,
  RateLimitStore,
} from "./rate-limit-store";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Login lockout policy. Keying the lockout on account + IP means a stranger
 * guessing passwords locks out only themselves, not the real owner. The
 * per-IP and account-wide ceilings stop one address trying many accounts and
 * many addresses trying one account.
 */
export const LOGIN_LIMITS = {
  pair: { max: 5, windowMs: 10 * MINUTE },
  ip: { max: 20, windowMs: 15 * MINUTE },
  account: { max: 100, windowMs: HOUR },
} as const;

const ENGAGEMENT_SESSION_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// How many app sessions' worth of events one network address may carry.
const SHARED_ADDRESS_FACTOR = 25;

export type EngagementEventType =
  | "offer-details-open"
  | "offer-impression"
  | "store-details-open"
  | "directions-click"
  | "contact-click"
  | "offer-report"
  | "search-zero-result";

const ENGAGEMENT_LIMITS: Record<EngagementEventType, { perIp: number; perEntity: number }> = {
  "offer-impression": { perIp: 2400, perEntity: 30 },
  "offer-details-open": { perIp: 600, perEntity: 10 },
  "store-details-open": { perIp: 600, perEntity: 10 },
  "directions-click": { perIp: 600, perEntity: 10 },
  "contact-click": { perIp: 600, perEntity: 10 },
  // Reports reach the admin queue, so they are limited tightly.
  "offer-report": { perIp: 20, perEntity: 3 },
  "search-zero-result": { perIp: 100, perEntity: 100 },
};

@Injectable()
export class AbuseProtectionService {
  private readonly logger = new Logger(AbuseProtectionService.name);
  private readonly store: RateLimitStore;
  private suspiciousRefreshCount = 0;

  constructor(@Optional() @Inject(RATE_LIMIT_STORE) store?: RateLimitStore) {
    this.store = store ?? new InMemoryRateLimitStore();
  }

  async assertLoginAllowed(identifier: string, ipAddress?: string): Promise<void> {
    const keys = this.loginKeys(identifier, ipAddress);
    const [pair, ip, account] = await Promise.all([
      this.store.peek(keys.pair, LOGIN_LIMITS.pair.windowMs),
      this.store.peek(keys.ip, LOGIN_LIMITS.ip.windowMs),
      this.store.peek(keys.account, LOGIN_LIMITS.account.windowMs),
    ]);
    if (
      pair >= LOGIN_LIMITS.pair.max ||
      ip >= LOGIN_LIMITS.ip.max ||
      account >= LOGIN_LIMITS.account.max
    ) {
      // Same response as a wrong password: no hint that a lock exists.
      throw new UnauthorizedException();
    }
  }

  async recordFailedLogin(identifier: string, ipAddress?: string): Promise<void> {
    const keys = this.loginKeys(identifier, ipAddress);
    const [, , account] = await Promise.all([
      this.store.hit(keys.pair, LOGIN_LIMITS.pair.windowMs),
      this.store.hit(keys.ip, LOGIN_LIMITS.ip.windowMs),
      this.store.hit(keys.account, LOGIN_LIMITS.account.windowMs),
    ]);
    if (account === LOGIN_LIMITS.account.max) {
      this.logger.warn(
        `Account-wide login ceiling reached for one identifier (${LOGIN_LIMITS.account.max}/hour); possible distributed guessing.`,
      );
    }
  }

  async recordSuccessfulLogin(identifier: string, ipAddress?: string): Promise<void> {
    await this.store.clear(this.loginKeys(identifier, ipAddress).pair);
  }

  async recordSuspiciousRefresh(_requestId?: string): Promise<void> {
    this.suspiciousRefreshCount += 1;
  }

  async assertOtpRequestAllowed(
    phone: string,
    ipAddress?: string,
    ipHourlyLimit = 200,
  ): Promise<void> {
    await this.assertRollingLimit(`otp:phone:${phone}`, 3, HOUR);
    if (ipAddress) {
      await this.assertRollingLimit(`otp:ip:${ipAddress}`, ipHourlyLimit, HOUR);
    }
  }

  /**
   * A cost-safety ceiling across all phones, not a fairness limit: keep it
   * well above normal traffic. A warning is logged at half of it so the team
   * can react before real users are refused.
   */
  async assertGlobalOtpDailyLimit(limit = 3000): Promise<void> {
    const count = await this.assertRollingLimit("otp:global", limit, DAY);
    if (count === Math.ceil(limit / 2)) {
      this.logger.warn(
        `OTP volume reached 50% of the daily ceiling (${count}/${limit}); check for abuse or raise OTP_GLOBAL_DAILY_LIMIT.`,
      );
    }
  }

  async assertStoreSuggestionAllowed(userId: string): Promise<void> {
    await this.assertRollingLimit(`suggestion:user:${userId}`, 10, DAY);
  }

  async assertGuestStoreSuggestionAllowed(ipAddress?: string): Promise<void> {
    await this.assertRollingLimit(
      `suggestion:guest:ip:${ipAddress ?? "unknown"}`,
      5,
      15 * MINUTE,
    );
  }

  /**
   * Public merchant intake (no login): a few genuine submissions per hour is
   * plenty, and a daily cap per IP bounds what one address can queue for review.
   */
  async assertPublicIntakeAllowed(kind: "store" | "offer", ipAddress?: string): Promise<void> {
    const ip = ipAddress ?? "unknown";
    await this.assertRollingLimit(`intake:${kind}:ip:${ip}`, kind === "store" ? 3 : 5, HOUR);
    await this.assertRollingLimit(`intake:any:ip:${ip}`, 20, DAY);
  }

  async assertMediaUploadAllowed(userId: string, ipAddress?: string): Promise<void> {
    await this.assertRollingLimit(`media:user:${userId}`, 30, HOUR);
    if (ipAddress) {
      await this.assertRollingLimit(`media:ip:${ipAddress}`, 100, HOUR);
    }
  }

  /**
   * Two limits per 15 minutes. Per IP, generous: Libyan carriers put many
   * phones behind one public IP, and a tight per-IP limit dropped real
   * views. Per IP and offer/store, tight: one person cannot inflate a single
   * merchant's numbers. Search events have no entity and keep one limit.
   */
  /**
   * Engagement events are counted per app session when the app sends its
   * random per-launch id, because many Libyan mobile users share one network
   * address. The address still has a ceiling, so rotating ids cannot inflate
   * numbers without limit. Without a session id the address limits apply.
   */
  async assertEngagementEventAllowed(
    eventType: EngagementEventType,
    ipAddress?: string,
    entityId?: string,
    sessionId?: string,
  ): Promise<void> {
    const ip = ipAddress ?? "unknown";
    const limits = ENGAGEMENT_LIMITS[eventType];
    const session = sessionId && ENGAGEMENT_SESSION_PATTERN.test(sessionId) ? sessionId.toLowerCase() : null;
    const subject = session ? `session:${session}` : `ip:${ip}`;
    if (entityId) {
      await this.assertRollingLimit(
        `engagement:${eventType}:${subject}:entity:${entityId}`,
        limits.perEntity,
        15 * MINUTE,
      );
    }
    await this.assertRollingLimit(
      `engagement:${eventType}:${subject}`,
      limits.perIp,
      15 * MINUTE,
    );
    if (session) {
      await this.assertRollingLimit(
        `engagement:${eventType}:shared-ip:${ip}`,
        limits.perIp * SHARED_ADDRESS_FACTOR,
        15 * MINUTE,
      );
    }
  }

  /**
   * Records the attempt and refuses it when the estimated count in the
   * window exceeds the limit. Returns the estimated count.
   */
  private async assertRollingLimit(
    key: string,
    limit: number,
    windowMs: number,
  ): Promise<number> {
    const count = await this.store.hit(key, windowMs);
    if (count > limit) {
      throw new HttpException("Rate limit exceeded", HttpStatus.TOO_MANY_REQUESTS);
    }
    return count;
  }

  private loginKeys(identifier: string, ipAddress?: string) {
    const account = identifier.trim().toLowerCase();
    const ip = ipAddress ?? "unknown";
    return {
      pair: `login-fail:pair:${account}|${ip}`,
      ip: `login-fail:ip:${ip}`,
      account: `login-fail:account:${account}`,
    };
  }
}
