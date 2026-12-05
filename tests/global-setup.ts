import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export default function setup() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const databaseUrl =
    process.env.TEST_DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/cascade_test";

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
