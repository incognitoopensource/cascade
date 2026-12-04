import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_20%_10%,rgba(99,102,241,0.35),transparent_65%),radial-gradient(50%_40%_at_90%_90%,rgba(245,158,11,0.18),transparent_70%)]" />
        <div className="relative">
          <Logo tone="light" />
        </div>

        <div className="relative max-w-sm">
          <blockquote className="text-2xl font-semibold leading-snug tracking-tight">
            &ldquo;The best incident tool is the one everyone can open at 3am and understand in five
            seconds.&rdquo;
          </blockquote>
          <p className="mt-4 text-[13px] text-white/45">Cascade design principle</p>

          <ul className="mt-10 space-y-3 text-[13px] text-white/60">
            {[
              "Local accounts — scrypt hashes in SQLite",
              "Workspaces with admin, member, responder and viewer roles",
              "Invites are local links: nothing is emailed",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.79 6.8-6.8a1 1 0 011.4 0z"
                    clipRule="evenodd"
                  />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] text-white/30">
          Cascade · a local-only demo. Not affiliated with any commercial incident platform.
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center bg-mist-50 px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
