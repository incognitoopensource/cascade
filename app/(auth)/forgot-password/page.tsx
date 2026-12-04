import Link from "next/link";
import { redirect } from "next/navigation";
import { ResetRequestForm } from "@/components/auth/reset-forms";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Reset password" };

export default async function ForgotPasswordPage() {
  const user = await currentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="card p-7 sm:p-8">
      <h1 className="text-[26px] font-bold tracking-tight text-ink-900">Reset your password</h1>
      <p className="mt-1.5 text-sm text-ink-600">
        Enter your account email and Cascade will generate a one-hour reset link locally.
      </p>

      <div className="mt-6">
        <ResetRequestForm />
      </div>

      <p className="mt-6 border-t border-mist-200 pt-5 text-center text-sm text-ink-600">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-500">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
