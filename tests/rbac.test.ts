import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  changeRole,
  createTeam,
  getTeamForUser,
  inviteMember,
  removeMember,
} from "@/lib/team-service";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

async function seedTeam() {
  const ada = await createUser("ada@cascade.dev", "Ada Okafor");
  const miguel = await createUser("miguel@cascade.dev", "Miguel Santos");
  const priya = await createUser("priya@cascade.dev", "Priya Raman");
  const team = await createTeam(ada.id, { name: "Platform" });

  const [miguelMembership, priyaMembership] = await Promise.all([
    db.membership.create({ data: { userId: miguel.id, teamId: team.id, role: "RESPONDER" } }),
    db.membership.create({ data: { userId: priya.id, teamId: team.id, role: "VIEWER" } }),
  ]);

  const adaMembership = await db.membership.findFirstOrThrow({
    where: { teamId: team.id, userId: ada.id },
  });

  return { ada, miguel, priya, team, adaMembership, miguelMembership, priyaMembership };
}

describe("RBAC denial", () => {
  beforeEach(resetDb);

  it("blocks non-admins from inviting and from changing roles", async () => {
    const { miguel, priya, team, adaMembership } = await seedTeam();

    await expect(
      inviteMember(miguel.id, team.id, { email: "new@cascade.dev", role: "MEMBER" }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      changeRole(miguel.id, team.id, adaMembership.id, "MEMBER"),
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      inviteMember(priya.id, team.id, { email: "new@cascade.dev", role: "MEMBER" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("stops admins from demoting or removing the only admin", async () => {
    const { ada, team, adaMembership } = await seedTeam();

    await expect(changeRole(ada.id, team.id, adaMembership.id, "MEMBER")).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expect(removeMember(ada.id, team.id, adaMembership.id)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("lets an admin change roles and remove members", async () => {
    const { ada, team, miguelMembership } = await seedTeam();

    const updated = await changeRole(ada.id, team.id, miguelMembership.id, "MEMBER");
    expect(updated.role).toBe("MEMBER");

    await removeMember(ada.id, team.id, miguelMembership.id);
    const remaining = await db.membership.findUnique({
      where: { userId_teamId: { userId: miguelMembership.userId, teamId: team.id } },
    });
    expect(remaining).toBeNull();
  });

  it("hides workspaces from non-members", async () => {
    const { team } = await seedTeam();
    const outsider = await createUser("outsider@cascade.dev", "Out Sider");

    await expect(getTeamForUser(outsider.id, team.slug)).rejects.toBeInstanceOf(NotFoundError);
  });
});
