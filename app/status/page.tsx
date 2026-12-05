import Link from "next/link";
import { Logo } from "@/components/brand";
import { SERVICE_STATE_LABELS, uptimeTone } from "@/lib/status";
import { buildStatusViewForServices, listPublishedExternalPages } from "@/lib/status-page-service";

export const metadata = {
  title: "Cascade status pages",
  description: "Public service health and incident history for the Cascade demo.",
};

// Live page badges depend on current incidents, so never serve a build-time snapshot.
export const dynamic = "force-dynamic";

export default async function StatusIndexPage() {
  const pages = await listPublishedExternalPages();
  const withViews = await Promise.all(
    pages.map(async (page) => ({
      page,
      view: await buildStatusViewForServices(page.services.map((entry) => entry.serviceId)),
    })),
  );

  return (
    <div className="min-h-screen bg-mist-50">
      <header className="bg-ink-950 px-5 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo tone="light" href="/status" />
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
              Status
            </span>
          </div>
          <Link href="/login" className="text-[12px] font-medium text-white/40 hover:text-white">
            Admin sign in
          </Link>
        </div>
      </header>

      <div className="bg-ink-950 px-5 pb-12 pt-4 text-white">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-3xl font-bold tracking-tight">Status pages</h1>
          <p className="mt-1.5 text-[13px] text-white/50">
            {pages.length === 0
              ? "No published external status pages yet."
              : "Choose a status page to see live service health."}
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-4xl space-y-3 px-5 py-8">
        {withViews.length === 0 ? (
          <div className="card px-6 py-12 text-center">
            <p className="text-sm font-medium text-ink-800">No published status pages</p>
            <p className="mt-1 text-[12.5px] text-ink-600">
              An admin can create and publish an external status page from the dashboard.
            </p>
          </div>
        ) : (
          withViews.map(({ page, view }) => (
            <Link
              key={page.id}
              href={`/status/${page.slug}`}
              className="card block p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-900">{page.name}</h2>
                  <p className="mt-0.5 text-[12px] text-ink-600/60">
                    {page.team.name} · {page.services.length} services
                  </p>
                </div>
                <span
                  className={`badge ${
                    view.overall === "operational"
                      ? "bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20"
                      : view.overall === "degraded"
                        ? "bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20"
                        : "bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20"
                  }`}
                >
                  {SERVICE_STATE_LABELS[view.overall]}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 border-t border-mist-200 pt-3 text-[11.5px] text-ink-600/60">
                {view.services.slice(0, 4).map((service) => (
                  <span key={service.id} className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        service.state === "operational"
                          ? "bg-emerald-500"
                          : service.state === "degraded"
                            ? "bg-amber-500"
                            : "bg-red-500"
                      }`}
                    />
                    {service.name}
                  </span>
                ))}
              </div>
            </Link>
          ))
        )}
      </main>
    </div>
  );
}
