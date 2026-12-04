import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand";
import { Avatar } from "@/components/ui/avatar";
import { currentUser } from "@/lib/session";

export default async function LandingPage() {
  const user = await currentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-ink-950 text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,0.35),transparent_70%)]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Logo tone="light" />
        <nav className="flex items-center gap-2">
          <Link href="/login" className="btn-quiet text-white/80 hover:bg-white/5 hover:text-white">
            Sign in
          </Link>
          <Link
            href="/signup"
            className="btn bg-white px-4 text-sm text-ink-900 hover:bg-mist-100"
          >
            Create workspace
          </Link>
        </nav>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 pb-24">
        <div className="grid items-center gap-14 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-300">
              <span className="h-1.5 w-1.5 rounded-full bg-ember-400" />
              Phase 1 · auth, teams &amp; roles
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.06] tracking-tight sm:text-6xl">
              Calm command for
              <span className="block bg-gradient-to-r from-brand-300 via-brand-400 to-ember-400 bg-clip-text text-transparent">
                messy incidents.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/65">
              Cascade is a PagerDuty-style incident workspace built to run entirely on your
              machine. Phase 1 brings local accounts, workspaces and role-based access — every
              screen you see is backed by a SQLite file, with no accounts, keys or cloud calls.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn bg-brand-500 px-5 text-white hover:bg-brand-400">
                Start a workspace
              </Link>
              <Link
                href="/login"
                className="btn border border-white/15 bg-white/5 px-5 text-white hover:bg-white/10"
              >
                Sign in to the demo
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-3 text-[13px] text-white/50">
              <span className="flex -space-x-2">
                {["Ada Okafor", "Miguel Santos", "Priya Raman"].map((name) => (
                  <Avatar key={name} name={name} size={26} className="ring-2 ring-ink-950" />
                ))}
              </span>
              Seeded demo teams, ready to explore.
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 rounded-[28px] bg-gradient-to-br from-brand-500/20 via-transparent to-ember-500/10 blur-2xl" />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-white/50">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  Live incident
                </div>
                <span className="badge bg-red-500/15 text-red-200">Triggered</span>
              </div>
              <h2 className="mt-3 text-lg font-semibold leading-snug">
                Elevated 5xx rate on checkout-api
              </h2>
              <p className="mt-1 text-[13px] text-white/55">
                SEV-2 · Payments · 3 responders paged
              </p>

              <div className="mt-5 space-y-3">
                {[
                  { name: "Miguel Santos", action: "acknowledged", when: "2 min ago", tone: "bg-emerald-400" },
                  { name: "Lena Fischer", action: "notified", when: "1 min ago", tone: "bg-ember-400" },
                  { name: "Ada Okafor", action: "escalated to Level 2", when: "now", tone: "bg-brand-400" },
                ].map((item) => (
                  <div key={item.name} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5">
                    <Avatar name={item.name} size={30} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-white/90">{item.name}</p>
                      <p className="truncate text-[11px] text-white/45">{item.action}</p>
                    </div>
                    <span className="text-[11px] text-white/40">{item.when}</span>
                    <span className={`h-1.5 w-1.5 rounded-full ${item.tone}`} />
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-white/45">
                <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-11.25a.75.75 0 00-1.5 0v4.5c0 .199.079.39.22.53l2.25 2.25a.75.75 0 101.06-1.06l-2.03-2.03v-4.19z"
                    clipRule="evenodd"
                  />
                </svg>
                Mock preview — incident lifecycle lands in Phase 5.
              </div>
            </div>
          </div>
        </div>

        <div className="mt-24 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Runs on this machine",
              body: "Next.js + SQLite + Prisma. No external auth, email or payment providers, no API keys.",
            },
            {
              title: "Real access control",
              body: "Admin, Member, Responder and Viewer roles enforced on the server — not just hidden buttons.",
            },
            {
              title: "Evidence-led design",
              body: "Public auth patterns were studied with REA; every claim is labelled SEEN, INFERRED or UNKNOWN.",
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <h3 className="text-sm font-semibold text-white">{card.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-white/50">{card.body}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="relative border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-[12px] text-white/40">
          <span>Cascade — a local demo. Not affiliated with any commercial incident platform.</span>
          <span className="flex items-center gap-3">
            <Link href="/status" className="hover:text-white/70">
              Status page
            </Link>
            <span>Demo sign-in: ada@cascade.dev / demo1234</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
