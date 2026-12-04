import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Notice } from "@/components/ui/notice";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; next?: string }>;
}) {
  const user = await currentUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const next =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : undefined;

  return (
    <div className="space-y-5">
      <div className="card p-7 sm:p-8">
        <h1 className="text-[26px] font-bold tracking-tight text-ink-900">Welcome back</h1>
        <p className="mt-1.5 text-sm text-ink-600">
          Sign in to your local Cascade workspace.
        </p>

        {params.reset ? (
          <div className="mt-4">
            <Notice tone="success">Password updated. Sign in with your new password.</Notice>
          </div>
        ) : null}

        <div className="mt-6">
          <SignInForm next={next} />
        </div>

        <p className="mt-6 border-t border-mist-200 pt-5 text-center text-sm text-ink-600">
          New to Cascade?{" "}
          <Link href="/signup" className="font-semibold text-brand-600 hover:text-brand-500">
            Create a workspace
          </Link>
        </p>
      </div>

      <div className="rounded-2xl border border-dashed border-mist-200 bg-white/60 px-4 py-3 text-center text-[12px] leading-relaxed text-ink-600">
        <span className="font-semibold text-ink-800">Demo accounts</span> · ada@cascade.dev (admin),
        miguel@cascade.dev (responder), priya@cascade.dev (viewer) — password{" "}
        <span className="font-mono">demo1234</span>
      </div>
    </div>
  );
}
