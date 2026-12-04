import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam, listTeamsForUser, slugify } from "@/lib/team-service";
import { ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

describe("create team", () => {
  beforeEach(resetDb);

  it("creates a workspace with the creator as admin and a unique slug", async () => {
    const user = await createUser("ada@cascade.dev", "Ada Okafor");

    const team = await createTeam(user.id, {
      name: "Core Platform",
      description: "APIs and edge",
    });

    expect(team.slug).toBe("core-platform");
    expect(team.description).toBe("APIs and edge");

    const membership = await db.membership.findUniqueOrThrow({
      where: { userId_teamId: { userId: user.id, teamId: team.id } },
    });
    expect(membership.role).toBe("ADMIN");
  });

  it("de-duplicates slugs across workspaces", async () => {
    const user = await createUser("ada@cascade.dev", "Ada Okafor");

    const first = await createTeam(user.id, { name: "Core Platform" });
    const second = await createTeam(user.id, { name: "Core Platform" });

    expect(first.slug).toBe("core-platform");
    expect(second.slug).toBe("core-platform-2");
  });

  it("lists only the caller's workspaces", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const jonas = await createUser("jonas@cascade.dev", "Jonas Weber");

    const platform = await createTeam(ada.id, { name: "Platform" });
    await createTeam(jonas.id, { name: "Payments" });

    const adaTeams = await listTeamsForUser(ada.id);
    expect(adaTeams.map((team) => team.slug)).toEqual([platform.slug]);
    expect(adaTeams[0].memberships[0]?.role).toBe("ADMIN");
  });

  it("rejects invalid names and normalizes messy input into slugs", async () => {
    const user = await createUser("ada@cascade.dev", "Ada Okafor");

    await expect(createTeam(user.id, { name: "a" })).rejects.toBeInstanceOf(ValidationError);
    expect(slugify("  Payments & Billing!! ")).toBe("payments-billing");
  });
});
