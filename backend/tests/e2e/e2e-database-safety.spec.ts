import {
  assertE2eDatabaseSafety,
  e2eDatabaseName,
} from "./e2e-database-safety";

describe("E2E database safety guard", () => {
  const safeUrl =
    "postgresql://user:password@localhost:5432/affario_e2e?schema=public";

  it("accepts an explicitly marked isolated E2E database", () => {
    expect(
      assertE2eDatabaseSafety({
        AFFARIO_E2E_DATABASE: "true",
        DATABASE_URL: safeUrl,
        NODE_ENV: "test",
      }),
    ).toBe("affario_e2e");
  });

  it.each([
    {
      AFFARIO_E2E_DATABASE: "true",
      DATABASE_URL: "postgresql://user:password@localhost:5432/affario_db",
      NODE_ENV: "test",
    },
    {
      AFFARIO_E2E_DATABASE: undefined,
      DATABASE_URL: safeUrl,
      NODE_ENV: "test",
    },
    {
      AFFARIO_E2E_DATABASE: "true",
      DATABASE_URL: "postgresql://user:password@localhost:5432/affario_manual",
      NODE_ENV: "test",
    },
    {
      AFFARIO_E2E_DATABASE: "true",
      DATABASE_URL: safeUrl,
      NODE_ENV: "production",
    },
    {
      AFFARIO_E2E_DATABASE: "true",
      DATABASE_URL: safeUrl,
      NODE_ENV: "staging",
    },
  ])("rejects an unsafe environment", (environment) => {
    expect(() => assertE2eDatabaseSafety(environment)).toThrow(
      "Refusing to run E2E tests because DATABASE_URL does not point to an isolated E2E database.",
    );
  });

  it("rejects a malformed database URL", () => {
    expect(() => e2eDatabaseName("not-a-url")).toThrow(
      "Refusing to run E2E tests because DATABASE_URL does not point to an isolated E2E database.",
    );
  });
});
