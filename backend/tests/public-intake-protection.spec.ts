import { HttpException, HttpStatus } from "@nestjs/common";
import { AbuseProtectionService } from "../src/abuse-protection/abuse-protection.service";
import { PilotIntakeController } from "../src/pilot-ops/pilot-ops.controller";
import { StoreSuggestionsController } from "../src/store-suggestions/store-suggestions.controller";

const request = (ip: string) =>
  ({ ip, requestId: "req-1", header: () => "jest" }) as never;

const storeBody = {
  storeName: "مخبز الندى",
  categoryId: "00000000-0000-4000-8002-000000000001",
  cityId: "00000000-0000-4000-8003-000000000001",
  areaId: "00000000-0000-4000-8004-000000000001",
};

function intake() {
  const pilotOps = {
    createStoreSubmission: jest.fn().mockResolvedValue({ id: "real-1", status: "pending_review", message: "ok" }),
    createOfferSubmission: jest.fn().mockResolvedValue({ id: "real-2", status: "pending_review", message: "ok" }),
  };
  const abuse = new AbuseProtectionService();
  return { pilotOps, abuse, controller: new PilotIntakeController(pilotOps as never, abuse) };
}

describe("public merchant intake protection", () => {
  it("stores a normal submission", async () => {
    const { controller, pilotOps } = intake();
    const response = await controller.storeSubmission(storeBody as never, request("198.51.100.1"));
    expect(pilotOps.createStoreSubmission).toHaveBeenCalledTimes(1);
    expect(response.data).toMatchObject({ id: "real-1" });
  });

  it("answers a filled bot-trap field with a fake success and stores nothing", async () => {
    const { controller, pilotOps } = intake();
    const response = await controller.storeSubmission(
      { ...storeBody, website: "http://spam.example" } as never,
      request("198.51.100.2"),
    );
    expect(pilotOps.createStoreSubmission).not.toHaveBeenCalled();
    expect(response).toMatchObject({ success: true, data: { status: "pending_review" } });
    expect((response.data as { id: string }).id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("allows three store submissions per IP per hour, then refuses with 429", async () => {
    const { controller, pilotOps } = intake();
    for (let i = 0; i < 3; i += 1) {
      await controller.storeSubmission(storeBody as never, request("203.0.113.9"));
    }
    const fourth = controller.storeSubmission(storeBody as never, request("203.0.113.9"));
    await expect(fourth).rejects.toBeInstanceOf(HttpException);
    await fourth.catch((error: HttpException) =>
      expect(error.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS),
    );
    expect(pilotOps.createStoreSubmission).toHaveBeenCalledTimes(3);
    // Another address is unaffected.
    await expect(
      controller.storeSubmission(storeBody as never, request("198.51.100.3")),
    ).resolves.toMatchObject({ success: true });
  });

  it("counts bot-trap submissions against the rate limit too", async () => {
    const { controller } = intake();
    for (let i = 0; i < 5; i += 1) {
      await controller.offerSubmission({ storeName: "x", website: "y" } as never, request("203.0.113.10"));
    }
    await expect(
      controller.offerSubmission({ storeName: "x" } as never, request("203.0.113.10")),
    ).rejects.toBeInstanceOf(HttpException);
  });

  it("caps one IP at 20 intake submissions a day across both forms", async () => {
    const abuse = new AbuseProtectionService();
    // One submission every 31 minutes, alternating forms: each form is used
    // about once an hour (under its hourly limit), all within one UTC day.
    const start = Date.UTC(2027, 0, 10, 1, 0, 0);
    jest.useFakeTimers({ now: start });
    try {
      for (let i = 0; i < 20; i += 1) {
        jest.setSystemTime(start + i * 31 * 60_000);
        await expect(
          abuse.assertPublicIntakeAllowed(i % 2 ? "store" : "offer", "203.0.113.20"),
        ).resolves.toBeUndefined();
      }
      jest.setSystemTime(start + 20 * 31 * 60_000);
      await expect(
        abuse.assertPublicIntakeAllowed("offer", "203.0.113.20"),
      ).rejects.toBeInstanceOf(HttpException);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("guest store suggestion bot trap", () => {
  it("answers a filled bot-trap field with a first-time-looking success and stores nothing", async () => {
    const users = { suggestStoreGuest: jest.fn() };
    const controller = new StoreSuggestionsController(users as never);
    const response = await controller.createStoreSuggestion(
      { storeName: "متجر", website: "spam" } as never,
      request("198.51.100.4"),
    );
    expect(users.suggestStoreGuest).not.toHaveBeenCalled();
    expect(response).toMatchObject({ success: true, data: { status: "new", requestCount: 1 } });
  });
});
