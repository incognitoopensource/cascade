import { z } from "zod";
import { ROLES } from "./roles";
import { SEVERITIES, URGENCIES } from "./incident-meta";
import { ROTATIONS } from "./schedule-meta";
import { INTEGRATION_KINDS } from "./integration-meta";
import { isValidTimeZone } from "./tz";
import { ValidationError } from "./errors";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .max(254, "Email is too long.")
  .transform((value) => value.toLowerCase())
  .pipe(z.email("Enter a valid email address."));

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name must be 80 characters or fewer.");

export const teamNameSchema = z
  .string()
  .trim()
  .min(2, "Workspace name must be at least 2 characters.")
  .max(60, "Workspace name must be 60 characters or fewer.");

export const teamDescriptionSchema = z
  .string()
  .trim()
  .max(240, "Description must be 240 characters or fewer.")
  .optional();

export const roleSchema = z.enum(ROLES);

export const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

export const createTeamSchema = z.object({
  name: teamNameSchema,
  description: teamDescriptionSchema,
});

export const createServiceSchema = z.object({
  teamId: z.string().min(1, "Choose a workspace."),
  name: z.string().trim().min(2, "Service name must be at least 2 characters.").max(80, "Service name is too long."),
  description: z.string().trim().max(240, "Description must be 240 characters or fewer.").optional(),
});

export const inviteSchema = z.object({
  email: emailSchema,
  role: roleSchema,
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export function parseOrThrow<T extends z.ZodTypeAny>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new ValidationError(first?.message ?? "Invalid input.", first?.path?.join("."));
  }
  return result.data;
}

export const severitySchema = z.enum(SEVERITIES);
export const urgencySchema = z.enum(URGENCIES);

export const createIncidentSchema = z.object({
  teamId: z.string().min(1, "Choose a workspace."),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer.")
    .optional(),
  severity: severitySchema,
  urgency: urgencySchema,
  serviceId: z.string().optional(),
});

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^\d{2}:\d{2}$/;

export const createScheduleSchema = z
  .object({
    teamId: z.string().min(1, "Choose a workspace."),
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
    timezone: z.string().refine(isValidTimeZone, "Choose a valid time zone."),
    rotation: z.enum(ROTATIONS),
    customDays: z.string().optional(),
    startDate: z.string().regex(datePattern, "Choose a start date."),
    handoffTime: z.string().regex(timePattern, "Choose a handoff time."),
  })
  .superRefine((value, context) => {
    if (value.rotation !== "CUSTOM") return;
    const days = Number(value.customDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      context.addIssue({
        code: "custom",
        path: ["customDays"],
        message: "Custom rotations need a shift length of 1–30 days.",
      });
    }
  });

export const overrideSchema = z.object({
  userId: z.string().min(1, "Choose who takes the shift."),
  startDate: z.string().regex(datePattern, "Choose a start date."),
  startTime: z.string().regex(timePattern, "Choose a start time."),
  endDate: z.string().regex(datePattern, "Choose an end date."),
  endTime: z.string().regex(timePattern, "Choose an end time."),
  reason: z.string().trim().max(240, "Reason must be 240 characters or fewer.").optional(),
});

export const createPolicySchema = z.object({
  teamId: z.string().min(1, "Choose a workspace."),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  description: z.string().trim().max(240, "Description must be 240 characters or fewer.").optional(),
  repeatCount: z.coerce.number().int().min(0, "Repeat count cannot be negative.").max(9, "A policy can repeat at most 9 times."),
});

export const addRuleSchema = z.object({
  policyId: z.string().min(1, "Policy is required."),
  delayMinutes: z.coerce
    .number()
    .int("Delay must be whole minutes.")
    .min(0, "Delay cannot be negative.")
    .max(1440, "Delay must be 1440 minutes or fewer."),
  target: z.string().min(1, "Choose a target."),
});

export const createIntegrationSchema = z.object({
  teamId: z.string().min(1, "Choose a workspace."),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  kind: z.enum(INTEGRATION_KINDS),
});
