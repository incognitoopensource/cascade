import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateStatusPageDialog } from "@/components/status-pages/create-status-page-dialog";
import { currentUser } from "@/lib/session";
import { listStatusPages } from "@/lib/status-page-service";
import { writableTeams } from "@/lib/incident-service";

export const metadata = { title: "Status pages" };

export default async function StatusPagesPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const [pages, teams] = await Promise.all([listStatusPages(user.id), writableTeams(user.id)]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Communicate
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">Status pages</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Internal pages for your workspace, external pages for the public — pick the services to
            publish.
          </p>
        </div>
        {teams.length > 0 ? (
          <CreateStatusPageDialog teams={teams} />
        ) : (
          <span className="rounded-full border border-mist-200 bg-white px-3 py-1.5 text-[12px] font-medium text-ink-600/70">
            Viewers can read status pages but not create them
          </span>
        )}
      </div>

      {pages.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <h3 className="text-sm font-semibold text-ink-900">No status pages yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            Create an internal page for your team or an external page for customers.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {pages.map((page) => (
            <Link
              key={page.id}
              href={`/dashboard/status-pages/${page.id}`}
              className="card group p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
                    {page.name}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-ink-600/60">
                    {page.team.name} · /status/{page.slug}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`badge ${
                      page.visibility === "INTERNAL"
                        ? "bg-sky-500/10 text-sky-700 ring-1 ring-inset ring-sky-500/20"
                        : "bg-brand-500/10 text-brand-700 ring-1 ring-inset ring-brand-500/20"
                    }`}
                  >
                    {page.visibility === "INTERNAL" ? "Internal" : "External"}
                  </span>
                  <span
                    className={`badge ${
                      page.published
                        ? "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20"
                        : "bg-mist-200 text-ink-600 ring-1 ring-inset ring-ink-600/10"
                    }`}
                  >
                    {page.published ? "Published" : "Draft"}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-mist-200 pt-3 text-[11.5px] text-ink-600/60">
                <span>
                  {page.services.length} {page.services.length === 1 ? "service" : "services"} ·{" "}
                  {page._count.subscriptions}{" "}
                  {page._count.subscriptions === 1 ? "subscriber" : "subscribers"}
                </span>
                <span className="font-medium text-brand-600">Manage →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
