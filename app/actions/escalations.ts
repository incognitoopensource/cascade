"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { AppError } from "@/lib/errors";
import { addRule, createPolicy, deleteRule } from "@/lib/escalation-service";

export type PolicyFormState = { error?: string };

function messageFor(error: unknown): string {
  if (error instanceof AppError) return error.message;
  console.error("[cascade] escalation action failed", error);
  return "Something went wrong. Please try again.";
}

export async function createPolicyAction(
  _prev: PolicyFormState,
  formData: FormData,
): Promise<PolicyFormState> {
  const user = await currentUser();
  if (!user) redirect("/login");

  let id = "";
  try {
    const policy = await createPolicy(user.id, {
      teamId: String(formData.get("teamId") ?? ""),
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      repeatCount: String(formData.get("repeatCount") ?? "0"),
    });
    id = policy.id;
  } catch (error) {
    return { error: messageFor(error) };
  }

  revalidatePath("/dashboard/escalations");
  redirect(`/dashboard/escalations/${id}`);
}

export async function addRuleAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const policyId = String(formData.get("policyId") ?? "");

  try {
    await addRule(user.id, policyId, {
      delayMinutes: String(formData.get("delayMinutes") ?? "0"),
      target: String(formData.get("target") ?? ""),
    });
  } catch (error) {
    redirect(`/dashboard/escalations/${policyId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/escalations/${policyId}`);
  redirect(`/dashboard/escalations/${policyId}?notice=rule-added`);
}

export async function deleteRuleAction(formData: FormData): Promise<void> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const policyId = String(formData.get("policyId") ?? "");

  try {
    await deleteRule(user.id, String(formData.get("ruleId") ?? ""));
  } catch (error) {
    redirect(`/dashboard/escalations/${policyId}?error=${encodeURIComponent(messageFor(error))}`);
  }

  revalidatePath(`/dashboard/escalations/${policyId}`);
  redirect(`/dashboard/escalations/${policyId}?notice=rule-deleted`);
}
