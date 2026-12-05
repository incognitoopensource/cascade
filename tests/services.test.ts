import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createTeam } from "@/lib/team-service";
import { createService, listServices } from "@/lib/service-service";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createUser, resetDb } from "./helpers/db";

describe("service creation", () => {
  beforeEach(resetDb);

  it("creates a service in the caller's workspace", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const team = await createTeam(ada.id, { name: "Platform" });

    const service = await createService(ada.id, {
      teamId: team.id,
      name: "Checkout API",
      description: "Card authorization and checkout.",
    });

    expect(service.name).toBe("Checkout API");
    expect(service.description).toBe("Card authorization and checkout.");
    expect(service.teamId).toBe(team.id);
  });

  it("lists only the caller's workspace services", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const jonas = await createUser("jonas@cascade.dev", "Jonas Weber");

    const platform = await createTeam(ada.id, { name: "Platform" });
    const payments = await createTeam(jonas.id, { name: "Payments" });

    await createService(ada.id, { teamId: platform.id, name: "Checkout API" });
    await createService(jonas.id, { teamId: payments.id, name: "Billing Worker" });

    const adaServices = await listServices(ada.id);
    expect(adaServices.map((s) => s.name)).toEqual(["Checkout API"]);

    const jonasServices = await listServices(jonas.id);
    expect(jonasServices.map((s) => s.name)).toEqual(["Billing Worker"]);
  });

  it("rejects duplicate service names per workspace", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const team = await createTeam(ada.id, { name: "Platform" });

    await createService(ada.id, { teamId: team.id, name: "Checkout API" });
    await expect(
      createService(ada.id, { teamId: team.id, name: "Checkout API" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects invalid names", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const team = await createTeam(ada.id, { name: "Platform" });

    await expect(createService(ada.id, { teamId: team.id, name: "a" })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      createService(ada.id, { teamId: team.id, name: "   " }),
    ).rejects.toBeInstanceOf(ValidationError);

    const outsider = await createUser("outsider@cascade.dev", "Out Sider");
    await expect(
      createService(outsider.id, { teamId: team.id, name: "Outside" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects viewers from creating services", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const priya = await createUser("priya@cascade.dev", "Priya Raman");
    const team = await createTeam(ada.id, { name: "Platform" });
    await db.membership.create({ data: { userId: priya.id, teamId: team.id, role: "VIEWER" } });

    await expect(
      createService(priya.id, { teamId: team.id, name: "Viewer service" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
