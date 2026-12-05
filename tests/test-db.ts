import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

function readDatabaseUrlFromEnvFile(): string | null {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return null;
  const match = fs.readFileSync(envPath, "utf8").match(/^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m);
  return match?.[1] ?? null;
}

/**
 * Isolated Postgres schema for tests so `prisma db push --force-reset`
 * never touches the development data in the public schema.
 */
export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;

  const base = process.env.DATABASE_URL ?? readDatabaseUrlFromEnvFile();
  if (!base) {
    throw new Error("DATABASE_URL (or TEST_DATABASE_URL) is required to run tests.");
  }

  const url = new URL(base);
  // DDL needs a direct connection; pgbouncer (6543) does not support it.
  if (url.port === "6543") url.port = "5432";
  url.searchParams.set("schema", "cascade_test");
  return url.toString();
}
