import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTeam } from "@/lib/team-service";
import { createUser, resetDb } from "./helpers/db";
import {
  attemptNotification,
  createNotification,
  deliveryLog,
  getPreferences,
  listInbox,
  markAllRead,
  processDueNotifications,
  sendTestNotification,
  unreadCount,
  updatePreference,
} from "@/lib/notification-service";
import { ValidationError } from "@/lib/errors";

describe("notifications (local mock)", () => {
  beforeEach(resetDb);
  afterEach(() => vi.restoreAllMocks());

  it("creates a notification and delivers it through the mock provider", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");

    const notification = await createNotification(ada.id, {
      channel: "IN_APP",
      subject: "Test subject",
      body: "Test body",
    });
    expect(notification?.status).toBe("PENDING");

    const sent = await attemptNotification(notification!.id);
    expect(sent.status).toBe("SENT");
    expect(sent.sentAt).toBeInstanceOf(Date);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("[cascade:mock] IN_APP"));
  });

  it("retries a failing delivery with backoff and gives up after max attempts", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    await updatePreference(ada.id, "SMS", { enabled: true, target: null });

    const notification = await createNotification(ada.id, {
      channel: "SMS",
      subject: "Paging SMS",
      body: "Needs a phone",
    });
    const t0 = new Date();

    const first = await attemptNotification(notification!.id, t0);
    expect(first.status).toBe("PENDING");
    expect(first.attempts).toBe(1);
    expect(first.lastError).toMatch(/No phone number/);
    expect(first.nextAttemptAt!.getTime()).toBe(t0.getTime() + 60 * 1000);

    const second = await attemptNotification(notification!.id, new Date(t0.getTime() + 2 * 60 * 1000));
    expect(second.attempts).toBe(2);
    expect(second.status).toBe("PENDING");

    const third = await attemptNotification(notification!.id, new Date(t0.getTime() + 10 * 60 * 1000));
    expect(third.attempts).toBe(3);
    expect(third.status).toBe("FAILED");
    expect(third.nextAttemptAt).toBeNull();
  });

  it("records delivery status, inbox entries and read state", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const team = await createTeam(ada.id, { name: "Platform" });

    const notification = await createNotification(ada.id, {
      channel: "EMAIL",
      subject: "Assigned incident",
      body: "You have a new incident",
      teamId: team.id,
    });
    await attemptNotification(notification!.id);

    const inbox = await listInbox(ada.id);
    expect(inbox).toHaveLength(1);
    expect(inbox[0].status).toBe("SENT");
    expect(await unreadCount(ada.id)).toBe(1);

    await markAllRead(ada.id);
    expect(await unreadCount(ada.id)).toBe(0);

    const log = await deliveryLog(ada.id);
    expect(log).toHaveLength(1);
    expect(log[0].user?.name).toBe("Ada Okafor");
  });

  it("respects per-channel preferences", async () => {
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");
    const prefs = await getPreferences(ada.id);

    expect(prefs).toHaveLength(4);
    const email = prefs.find((pref) => pref.channel === "EMAIL")!;
    expect(email.enabled).toBe(true);
    expect(email.target).toBe("ada@cascade.dev");
    expect(prefs.find((pref) => pref.channel === "SMS")!.enabled).toBe(false);

    await updatePreference(ada.id, "SMS", { enabled: true, target: "+1 555 0100" });
    const sms = await createNotification(ada.id, {
      channel: "SMS",
      subject: "SMS test",
      body: "Delivering",
    });
    const delivered = await attemptNotification(sms!.id);
    expect(delivered.status).toBe("SENT");

    await updatePreference(ada.id, "EMAIL", { enabled: false, target: "ada@cascade.dev" });
    const skipped = await createNotification(ada.id, {
      channel: "EMAIL",
      subject: "Disabled",
      body: "Should not be created",
    });
    expect(skipped).toBeNull();

    await expect(
      sendTestNotification(ada.id, { channel: "EMAIL", subject: "Nope", body: "Disabled" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("sends a test notification and logs it locally", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const ada = await createUser("ada@cascade.dev", "Ada Okafor");

    const notification = await sendTestNotification(ada.id, {
      channel: "IN_APP",
      subject: "Hello from the test button",
      body: "Local only",
    });

    expect(notification.status).toBe("SENT");
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("Hello from the test button"),
    );
  });
});
