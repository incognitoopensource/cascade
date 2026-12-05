import { execSync } from "node:child_process";

// Vercel sets VERCEL_ENV to "production" | "preview" | "development".
// Only production applies migrations: preview deployments share the production
// database, so they must never mutate its schema.
if (process.env.VERCEL_ENV !== "production") {
  console.log(
    `[migrate] skipped (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"})`,
  );
  process.exit(0);
}

console.log("[migrate] applying migrations to the production database");
execSync("npx prisma migrate deploy", { stdio: "inherit" });
