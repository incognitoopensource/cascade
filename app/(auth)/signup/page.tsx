import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Create a workspace" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; email?: string }>;
}) {
  const user = await currentUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const inviteToken = params.invite?.trim() || undefined;
  const email = params.email?.trim() || "";

  return (
    <div className="space-y-5">
      <div className="card p-7 sm:p-8">
        <h1 className="text-[26px] font-bold tracking-tight text-ink-900">Create your workspace</h1>
        <p className="mt-1.5 text-sm text-ink-600">
          Two minutes, no credit card, no email — everything stays on this machine.
        </p>

        <div className="mt-6">
          <SignUpForm inviteToken={inviteToken} initialEmail={email} />
        </div>

        <p className="mt-6 border-t border-mist-200 pt-5 text-center text-sm text-ink-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-500">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
