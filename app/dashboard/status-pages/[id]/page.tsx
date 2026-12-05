import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateStatusPageAction } from "@/app/actions/status-pages";
import { CopyField } from "@/components/ui/copy-field";
import { ErrorNote, Notice } from "@/components/ui/notice";
import { AppError } from "@/lib/errors";
import { SERVICE_STATE_LABELS, uptimeTone } from "@/lib/status";
import {
  buildStatusViewForServices,
  getStatusPageForUser,
  teamServices,
} from "@/lib/status-page-service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Status page" };

export default async function StatusPageDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const query = await searchParams;

  let data;
  try {
    data = await getStatusPageForUser(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }

  const { page, membership } = data;
  const canEdit = membership.role !== "VIEWER";
  const allServices = await teamServices(page.teamId);
  const selected = new Set(page.services.map((entry) => entry.serviceId));
  const view = await buildStatusViewForServices(page.services.map((entry) => entry.serviceId));
  const publicPath = `/status/${page.slug}`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/status-pages"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-600/70 hover:text-brand-600"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          All status pages
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink-900">{page.name}</h1>
              <span className="rounded-full bg-mist-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">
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
            <p className="mt-1 text-[12.5px] text-ink-600/70">
              {page.team.name} · {page.services.length} services · {page.subscriptions.length}{" "}
              subscribers
            </p>
          </div>
          {page.visibility === "EXTERNAL" && page.published ? (
            <Link href={publicPath} className="btn btn-ghost" target="_blank">
              View public page ↗
            </Link>
          ) : null}
        </div>
      </div>

      {query.error ? <ErrorNote message={query.error} /> : null}
      {query.notice === "saved" ? <Notice tone="success">Status page saved.</Notice> : null}
      {!canEdit ? (
        <Notice>You have Viewer access: status pages are read-only.</Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Health preview</h2>
            <p className="mb-3 mt-1 text-[12px] text-ink-600/70">
              Live view of the services on this page, computed from open incidents.
            </p>

            {view.services.length === 0 ? (
              <p className="text-[12.5px] text-ink-600/70">
                No services selected yet — pick at least one on the right.
              </p>
            ) : (
              <div className="space-y-2">
                {view.services.map((service) => (
                  <div
                    key={service.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-mist-200 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-900">
                        {service.name}
                        <span
                          className={`badge ${
                            service.state === "operational"
                              ? "bg-emerald-500/10 text-emerald-700"
                              : service.state === "degraded"
                                ? "bg-amber-500/10 text-amber-700"
                                : "bg-red-500/10 text-red-700"
                          }`}
                        >
                          {SERVICE_STATE_LABELS[service.state]}
                        </span>
                      </p>
                      <p className="text-[11px] text-ink-600/60">{service.team}</p>
                    </div>
                    {[service.uptime.h24, service.uptime.d7, service.uptime.d30].map((value, index) => (
                      <span
                        key={index}
                        className={`w-[60px] text-right font-mono text-[11.5px] font-semibold ${uptimeTone(value)}`}
                      >
                        {value.toFixed(2)}%
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Active incidents</h2>
            {view.timeline.filter((incident) => incident.status !== "RESOLVED").length === 0 ? (
              <p className="mt-2 text-[12.5px] text-ink-600/70">No active incidents.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {view.timeline
                  .filter((incident) => incident.status !== "RESOLVED")
                  .map((incident) => (
                    <li key={incident.id} className="rounded-xl border border-mist-200 px-3.5 py-2.5">
                      <p className="text-[12.5px] font-medium text-ink-900">{incident.title}</p>
                      <p className="text-[11px] text-ink-600/60">
                        {incident.service?.name ?? incident.team.name} · {incident.status}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Page link</h2>
            <div className="mt-2">
              <CopyField value={publicPath} label="Path" />
            </div>
            <p className="hint">
              {page.visibility === "EXTERNAL"
                ? page.published
                  ? "Publicly reachable while published."
                  : "Publish the page to make it reachable."
                : "Internal pages are only visible to workspace members in the dashboard."}
            </p>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Settings</h2>
            <form action={updateStatusPageAction} className="mt-3 space-y-3">
              <input type="hidden" name="pageId" value={page.id} />

              <div>
                <label htmlFor="page-name" className="label">Name</label>
                <input
                  id="page-name"
                  name="name"
                  defaultValue={page.name}
                  disabled={!canEdit}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="page-visibility" className="label">Visibility</label>
                <select
                  id="page-visibility"
                  name="visibility"
                  defaultValue={page.visibility}
                  disabled={!canEdit}
                  className="field"
                >
                  <option value="EXTERNAL">External (public)</option>
                  <option value="INTERNAL">Internal (workspace only)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-[12.5px] font-medium text-ink-700">
                <input
                  type="checkbox"
                  name="published"
                  defaultChecked={page.published}
                  disabled={!canEdit}
                  className="h-4 w-4 rounded border-mist-200 accent-brand-600"
                />
                Published
              </label>

              <div>
                <p className="label">Services on this page</p>
                {allServices.length === 0 ? (
                  <p className="text-[11.5px] text-ink-600/60">
                    This workspace has no services yet — create one first.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {allServices.map((service) => (
                      <li key={service.id}>
                        <label className="flex items-center gap-2 text-[12px] text-ink-700">
                          <input
                            type="checkbox"
                            name="serviceIds"
                            value={service.id}
                            defaultChecked={selected.has(service.id)}
                            disabled={!canEdit}
                            className="h-4 w-4 rounded border-mist-200 accent-brand-600"
                          />
                          {service.name}
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {canEdit ? (
                <button type="submit" className="btn btn-primary h-9 w-full text-[12px]">
                  Save status page
                </button>
              ) : null}
            </form>
          </section>

          <section className="card p-5">
            <h2 className="text-[15px] font-semibold text-ink-900">Subscribers</h2>
            {page.subscriptions.length === 0 ? (
              <p className="mt-2 text-[12.5px] text-ink-600/70">No subscribers yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {page.subscriptions.map((subscription) => (
                  <li key={subscription.id} className="truncate text-[12px] text-ink-700">
                    {subscription.email}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
