import Link from "next/link";
import { redirect } from "next/navigation";
import { signOutAction } from "@/app/actions/auth";
import { Logo } from "@/components/brand";
import { Avatar } from "@/components/ui/avatar";
import { currentUser } from "@/lib/session";

const primaryNav = [{ href: "/dashboard", label: "Overview", ready: true }];

const futureNav = [
  { label: "Incidents", phase: "Phase 2" },
  { label: "On-call", phase: "Phase 3" },
  { label: "Escalations", phase: "Phase 4" },
  { label: "Integrations", phase: "Phase 8" },
];

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    Overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      {paths[name] ?? null}
    </svg>
  );
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-mist-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-white/5 bg-ink-950 text-white md:flex">
        <div className="flex items-center justify-between px-5 pb-2 pt-6">
          <Logo tone="light" href="/dashboard" />
        </div>
        <p className="px-5 pb-5 text-[11px] font-medium uppercase tracking-[0.16em] text-white/30">
          Local demo · Phase 1
        </p>

        <nav className="flex-1 space-y-1 px-3">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-[13px] font-semibold text-white"
            >
              <NavIcon name={item.label} />
              {item.label}
            </Link>
          ))}

          <p className="px-3 pb-1 pt-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">
            Coming next
          </p>
          {futureNav.map((item) => (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/35"
            >
              <span className="h-[18px] w-[18px] rounded-md border border-white/10" />
              <span className="flex-1">{item.label}</span>
              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/30">
                {item.phase}
              </span>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar name={user.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-white/40">{user.email}</p>
            </div>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium text-white/50 transition hover:bg-white/5 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-mist-200 bg-white/80 px-4 py-3 backdrop-blur md:hidden">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-2">
          <Avatar name={user.name} size={30} />
          <form action={signOutAction}>
            <button type="submit" className="btn btn-ghost h-9 px-3 text-xs">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <div className="md:pl-[260px]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
      </div>
    </div>
  );
}
