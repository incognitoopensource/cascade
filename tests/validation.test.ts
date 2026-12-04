import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam, inviteMember } from "@/lib/team-service";
import {
  requestPasswordReset,
  resetPassword,
  resolveSession,
  signIn,
  signUp,
} from "@/lib/auth-service";
import { ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

describe("invalid input rejection", () => {
  beforeEach(resetDb);

  it("rejects malformed email, short team names and unknown roles", async () => {
    const user = await createUser("ada@cascade.dev", "Ada Okafor");
    const team = await createTeam(user.id, { name: "Platform" });

    await expect(
      inviteMember(user.id, team.id, { email: "not-an-email", role: "MEMBER" }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      inviteMember(user.id, team.id, { email: "sam@cascade.dev", role: "SUPERUSER" }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(createTeam(user.id, { name: " " })).rejects.toBeInstanceOf(ValidationError);
  });

  it("runs a full local password reset and invalidates old sessions", async () => {
    await createUser("ada@cascade.dev", "Ada Okafor", "oldpassword");
    const first = await signIn({ email: "ada@cascade.dev", password: "oldpassword" });

    const { token } = await requestPasswordReset("ada@cascade.dev");
    expect(token).toBeTruthy();
    expect(await requestPasswordReset("missing@cascade.dev")).toEqual({ token: null });

    await resetPassword(token!, "newpassword");
    expect(await resolveSession(first.token)).toBeNull();

    await expect(
      signIn({ email: "ada@cascade.dev", password: "oldpassword" }),
    ).rejects.toThrow(/Invalid email or password/);

    const second = await signIn({ email: "ada@cascade.dev", password: "newpassword" });
    expect((await resolveSession(second.token))?.user.email).toBe("ada@cascade.dev");
    expect(await db.passwordReset.count({ where: { usedAt: { not: null } } })).toBe(1);
  });

  it("rejects an unknown reset token", async () => {
    await expect(resetPassword("no-such-token", "newpassword")).rejects.toThrow(/invalid or has expired/);
  });
});
