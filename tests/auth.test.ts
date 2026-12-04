import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { signIn, signUp, resolveSession, type SessionIdentity } from "@/lib/auth-service";
import { ConflictError, ValidationError } from "@/lib/errors";
import { resetDb } from "./helpers/db";

describe("signup + sign in", () => {
  beforeEach(resetDb);

  it("creates an account, hashes the password and issues a working session", async () => {
    const { user, token } = await signUp({
      name: "Ada Okafor",
      email: "Ada@Cascade.dev",
      password: "demo1234",
    });

    expect(user.email).toBe("ada@cascade.dev");

    const stored = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.passwordHash).not.toContain("demo1234");
    expect(stored.passwordHash.startsWith("scrypt$")).toBe(true);

    const session: SessionIdentity | null = await resolveSession(token);
    expect(session?.user.id).toBe(user.id);
  });

  it("signs in with the right password and rejects the wrong one", async () => {
    await signUp({ name: "Ada Okafor", email: "ada@cascade.dev", password: "demo1234" });

    const { token } = await signIn({ email: "ada@cascade.dev", password: "demo1234" });
    expect((await resolveSession(token))?.user.email).toBe("ada@cascade.dev");

    await expect(signIn({ email: "ada@cascade.dev", password: "wrong-password" })).rejects.toThrow(
      /Invalid email or password/,
    );
  });

  it("rejects duplicate emails and weak passwords", async () => {
    await signUp({ name: "Ada Okafor", email: "ada@cascade.dev", password: "demo1234" });

    await expect(
      signUp({ name: "Ada Again", email: "ada@cascade.dev", password: "demo1234" }),
    ).rejects.toBeInstanceOf(ConflictError);

    await expect(
      signUp({ name: "Short Pass", email: "short@cascade.dev", password: "short" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
