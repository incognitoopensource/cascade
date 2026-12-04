import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { acceptInvite, createTeam, getInviteByToken, inviteMember } from "@/lib/team-service";
import { ConflictError, ForbiddenError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

describe("invite a member", () => {
  beforeEach(resetDb);

  it("creates a pending invite and lets the matching email join with that role", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const sam = await createUser("sam@cascade.dev", "Sam Ortiz");
    const team = await createTeam(ada.id, { name: "Platform" });

    const { token, email, role } = await inviteMember(ada.id, team.id, {
      email: "sam@cascade.dev",
      role: "RESPONDER",
    });
    expect(email).toBe("sam@cascade.dev");
    expect(role).toBe("RESPONDER");

    const invite = await getInviteByToken(token);
    expect(invite.team.slug).toBe("platform");

    const result = await acceptInvite(token, sam.id);
    expect(result.membership.role).toBe("RESPONDER");

    const membership = await db.membership.findUniqueOrThrow({
      where: { userId_teamId: { userId: sam.id, teamId: team.id } },
    });
    expect(membership.role).toBe("RESPONDER");

    await expect(acceptInvite(token, sam.id)).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses an invite used by a different account", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const sam = await createUser("sam@cascade.dev", "Sam Ortiz");
    const jonas = await createUser("jonas@cascade.dev", "Jonas Weber");
    const team = await createTeam(ada.id, { name: "Platform" });

    const { token } = await inviteMember(ada.id, team.id, {
      email: "sam@cascade.dev",
      role: "MEMBER",
    });

    await expect(acceptInvite(token, jonas.id)).rejects.toBeInstanceOf(ForbiddenError);
    const accepted = await acceptInvite(token, sam.id);
    expect(accepted.membership.role).toBe("MEMBER");
  });

  it("does not allow duplicate pending invites for the same email", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    await createUser("sam@cascade.dev", "Sam Ortiz");
    const team = await createTeam(ada.id, { name: "Platform" });

    await inviteMember(ada.id, team.id, { email: "sam@cascade.dev", role: "MEMBER" });
    await expect(
      inviteMember(ada.id, team.id, { email: "sam@cascade.dev", role: "VIEWER" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("refuses to invite someone who is already a member", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const sam = await createUser("sam@cascade.dev", "Sam Ortiz");
    const team = await createTeam(ada.id, { name: "Platform" });

    const { token } = await inviteMember(ada.id, team.id, {
      email: "sam@cascade.dev",
      role: "MEMBER",
    });
    await acceptInvite(token, sam.id);

    await expect(
      inviteMember(ada.id, team.id, { email: "sam@cascade.dev", role: "MEMBER" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
