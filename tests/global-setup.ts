import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export default function setup() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  execSync("npx prisma db push --skip-generate --force-reset", {
    cwd: path.resolve(root),
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "inherit",
  });
}
