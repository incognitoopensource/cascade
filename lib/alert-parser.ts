import { ValidationError } from "./errors";
import { SEVERITIES, type SeverityName, type UrgencyName } from "./incident-meta";

export interface ParsedAlert {
  title: string;
  description: string | null;
  severity: SeverityName;
  urgency: UrgencyName;
}

export function mapSeverityToken(value: string | undefined): SeverityName {
  if (!value) return "SEV3";
  const token = value.trim().toLowerCase();
  if (["critical", "sev1", "sev-1", "p1", "1", "fatal"].includes(token)) return "SEV1";
  if (["error", "sev2", "sev-2", "p2", "2", "major"].includes(token)) return "SEV2";
  if (["warning", "warn", "sev3", "sev-3", "p3", "3", "minor"].includes(token)) return "SEV3";
  if (["sev4", "sev-4", "p4", "4", "low"].includes(token)) return "SEV4";
  if (["info", "sev5", "sev-5", "p5", "5", "notice"].includes(token)) return "SEV5";
  return SEVERITIES.includes(value as SeverityName) ? (value as SeverityName) : "SEV3";
}

export function mapUrgencyToken(value: string | undefined, severity: SeverityName): UrgencyName {
  const token = value?.trim().toLowerCase();
  if (token === "high") return "HIGH";
  if (token === "low") return "LOW";
  return severity === "SEV1" || severity === "SEV2" ? "HIGH" : "LOW";
}

function pickString(source: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
  }
  return null;
}

/** Parse an inbound JSON alert into incident fields. */
export function parseAlertPayload(raw: string): ParsedAlert {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new ValidationError("Payload must be valid JSON.");
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new ValidationError("Payload must be a JSON object.");
  }

  const source = payload as Record<string, unknown>;
  const title = pickString(source, ["title", "summary", "alert", "name", "event"]);
  if (!title) throw new ValidationError("Alert payload needs a title or summary.");

  const description = pickString(source, ["description", "details", "message", "body"]);
  const severity = mapSeverityToken(pickString(source, ["severity", "priority", "level"]) ?? undefined);
  const urgency = mapUrgencyToken(
    pickString(source, ["urgency", "notification_urgency"]) ?? undefined,
    severity,
  );

  return {
    title: title.slice(0, 160),
    description: description?.slice(0, 2000) ?? null,
    severity,
    urgency,
  };
}

/** Local mock of an email alert integration: subject + body. */
export function parseEmailAlert(subject: string, body: string): ParsedAlert {
  const cleanSubject = subject.trim();
  const cleanBody = body.trim();
  const firstLine = cleanBody.split("\n").map((line) => line.trim()).find(Boolean) ?? "";

  const title = cleanSubject || firstLine.slice(0, 160);
  if (!title) throw new ValidationError("Email needs a subject or body.");

  return {
    title: title.slice(0, 160),
    description: cleanBody || null,
    severity: "SEV3",
    urgency: "HIGH",
  };
}
