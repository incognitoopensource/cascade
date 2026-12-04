import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-forms";

export const metadata = { title: "Set a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token?.trim();

  if (!token) {
    return (
      <div className="card p-7 sm:p-8">
        <h1 className="text-[26px] font-bold tracking-tight text-ink-900">Link not valid</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-600">
          This page needs a reset token. Request a fresh link from the reset page.
        </p>
        <Link href="/forgot-password" className="btn btn-primary mt-6 w-full">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="card p-7 sm:p-8">
      <h1 className="text-[26px] font-bold tracking-tight text-ink-900">Choose a new password</h1>
      <p className="mt-1.5 text-sm text-ink-600">
        The link is single-use and expires after one hour.
      </p>
      <div className="mt-6">
        <ResetPasswordForm token={token} />
      </div>
      <p className="mt-6 border-t border-mist-200 pt-5 text-center text-sm text-ink-600">
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-500">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
