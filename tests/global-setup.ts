import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { testDatabaseUrl } from "./test-db";

export default function setup() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const databaseUrl = testDatabaseUrl();

  execSync("npx prisma db push --skip-generate --force-reset", {
    cwd: path.resolve(root),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
    },
    stdio: "inherit",
  });
}
