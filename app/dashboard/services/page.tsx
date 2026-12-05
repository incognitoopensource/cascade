import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateServiceDialog } from "@/components/services/create-service-dialog";
import { currentUser } from "@/lib/session";
import { listServices } from "@/lib/service-service";
import { Notice } from "@/components/ui/notice";
import { writableTeams } from "@/lib/incident-service";

export const metadata = { title: "Services" };

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const query = await searchParams;

  const [services, teams] = await Promise.all([
    listServices(user.id),
    writableTeams(user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Services
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink-900">Services</h1>
          <p className="mt-1.5 text-sm text-ink-600">
            Services group incidents by function. Each service belongs to one workspace.
          </p>
        </div>
        <CreateServiceDialog teams={teams} />
      </div>

      {query.notice === "created" ? <Notice tone="success">Service created.</Notice> : null}

      {services.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist-100 text-ink-600/50">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 6v6M12 18v-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h3 className="mt-4 text-sm font-semibold text-ink-900">No services yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-600">
            Create a service to group its incidents together.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {services.map((service) => (
            <div
              key={service.id}
              className="card group p-5 transition hover:border-brand-300 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
                    {service.name}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-ink-600/60">{service.team.name}</p>
                </div>
                <span className={`badge bg-mist-200 text-ink-600 ring-1 ring-inset ring-ink-600/10`}>
                  {service._count.incidents}{" "}
                  {service._count.incidents === 1 ? "incident" : "incidents"}
                </span>
              </div>
              {service.description ? (
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-600/80">
                  {service.description}
                </p>
              ) : null}
              <div className="mt-3 flex items-center gap-2">
                <Link
                  href="/dashboard/incidents"
                  className="text-[11px] font-medium text-brand-600 hover:text-brand-500"
                >
                  Open incidents →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
