import Link from "next/link";
import { redirect } from "next/navigation";
import { acceptInviteAction } from "@/app/actions/team";
import { Avatar } from "@/components/ui/avatar";
import { ErrorNote } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { ROLE_LABELS, roleTone, type RoleName } from "@/lib/roles";
import { currentUser } from "@/lib/session";
import { getInviteByToken } from "@/lib/team-service";

export const metadata = { title: "Workspace invite" };

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;

  let invite;
  try {
    invite = await getInviteByToken(token);
  } catch (error) {
    const message =
      error instanceof AppError ? error.message : "This invite link could not be loaded.";
    return (
      <InviteShell>
        <ErrorNote message={message} />
        <Link href="/login" className="btn btn-primary mt-5 w-full">
          Go to sign in
        </Link>
      </InviteShell>
    );
  }

  const user = await currentUser();
  const role = invite.role as RoleName;

  if (!user) {
    return (
      <InviteShell invite={invite}>
        <p className="text-sm leading-relaxed text-ink-600">
          Sign in, or create an account with <strong className="text-ink-900">{invite.email}</strong>{" "}
          to accept this invite.
        </p>
        <div className="mt-5 grid gap-2">
          <Link
            href={`/signup?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(invite.email)}`}
            className="btn btn-primary w-full"
          >
            Create an account to accept
          </Link>
          <Link href={`/login?next=${encodeURIComponent(`/invites/${token}`)}`} className="btn btn-ghost w-full">
            I already have an account
          </Link>
        </div>
      </InviteShell>
    );
  }

  if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
    return (
      <InviteShell invite={invite}>
        <ErrorNote
          message={`This invite is for ${invite.email}, but you are signed in as ${user.email}. Sign out and sign in with the invited account.`}
        />
        <div className="mt-5 grid gap-2">
          <Link href="/dashboard" className="btn btn-ghost w-full">
            Back to dashboard
          </Link>
        </div>
      </InviteShell>
    );
  }

  return (
    <InviteShell invite={invite}>
      {query.error ? (
        <div className="mb-4">
          <ErrorNote message={query.error} />
        </div>
      ) : null}

      <form action={acceptInviteAction} className="space-y-3">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="btn btn-primary w-full">
          Accept invite as {ROLE_LABELS[role]}
        </button>
      </form>
      <Link href="/dashboard" className="btn btn-quiet mt-2 w-full">
        Not now
      </Link>
    </InviteShell>
  );
}

function InviteShell({
  children,
  invite,
}: {
  children: React.ReactNode;
  invite?: {
    team: { name: string; slug: string };
    invitedBy: { name: string };
    email: string;
    role: string;
  };
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-12">
      <div className="mb-6 flex items-center gap-2.5">
        <Avatar name={invite?.invitedBy.name ?? "Cascade"} size={34} />
        <div>
          <p className="text-[13px] font-semibold text-ink-900">
            {invite ? `${invite.invitedBy.name} invited you` : "Workspace invite"}
          </p>
          <p className="text-[11px] text-ink-600/60">Cascade · local invite</p>
        </div>
      </div>

      <div className="card p-7">
        {invite ? (
          <div className="mb-5">
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{invite.team.name}</h1>
            <div className="mt-2 flex items-center gap-2 text-[12px] text-ink-600">
              <span className={`badge ${roleTone(invite.role as RoleName)}`}>
                {ROLE_LABELS[invite.role as RoleName]}
              </span>
              <span className="font-mono">cascade.local/{invite.team.slug}</span>
            </div>
          </div>
        ) : (
          <h1 className="mb-4 text-xl font-bold tracking-tight text-ink-900">Invite</h1>
        )}
        {children}
      </div>
    </div>
  );
}
