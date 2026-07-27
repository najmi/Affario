export type E2eDatabaseEnvironment = {
  AFFARIO_E2E_DATABASE?: string;
  DATABASE_URL?: string;
  NODE_ENV?: string;
};

const refusalMessage =
  "Refusing to run E2E tests because DATABASE_URL does not point to an isolated E2E database.";

export function e2eDatabaseName(databaseUrl: string): string {
  try {
    const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");
    if (!databaseName) throw new Error();
    return databaseName;
  } catch {
    throw new Error(refusalMessage);
  }
}

export function assertE2eDatabaseSafety(
  environment: E2eDatabaseEnvironment = process.env,
): string {
  const databaseUrl = environment.DATABASE_URL;
  const environmentName = environment.NODE_ENV?.toLowerCase();
  if (
    environment.AFFARIO_E2E_DATABASE !== "true" ||
    !databaseUrl ||
    environmentName === "production" ||
    environmentName === "staging"
  ) {
    throw new Error(refusalMessage);
  }

  const databaseName = e2eDatabaseName(databaseUrl);
  const normalizedDatabaseName = databaseName.toLowerCase();
  if (
    normalizedDatabaseName === "affario_db" ||
    (!normalizedDatabaseName.includes("_e2e") &&
      !normalizedDatabaseName.includes("_test"))
  ) {
    throw new Error(refusalMessage);
  }
  return databaseName;
}
