"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/incidents", label: "Incidents" },
  { href: "/dashboard/on-call", label: "On-call" },
  { href: "/dashboard/escalations", label: "Escalation policies" },
  { href: "/dashboard/notifications", label: "Notifications" },
  { href: "/dashboard/integrations", label: "Integrations" },
  { href: "/dashboard/services", label: "Services" },
  { href: "/dashboard/status-pages", label: "Status pages" },
];

const future: Array<{ label: string; phase: string }> = [];

function NavIcon({ name }: { name: string }) {
  if (name === "Status pages") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M7 13h4M7 16h7" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "Integrations") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M9 7V4M15 7V4M7 7h10v5a5 5 0 01-10 0V7zM12 17v3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "Notifications") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M18 9a6 6 0 10-12 0c0 4-2 5-2 5h16s-2-1-2-5z" strokeLinejoin="round" />
        <path d="M10 19a2 2 0 004 0" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "Escalation policies") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M12 3a5 5 0 00-5 5v3L5 16h14l-2-5V8a5 5 0 00-5-5z" strokeLinejoin="round" />
        <path d="M10 19a2 2 0 004 0" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "On-call") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "Incidents") {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M12 3l9 16H3l9-16z" strokeLinejoin="round" />
        <path d="M12 9v4M12 16.5v.01" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

export function SideNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1 px-3">
      {links.map((item) => {
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
              active
                ? "bg-white/10 text-white"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <NavIcon name={item.label} />
            {item.label}
          </Link>
        );
      })}

      {future.length > 0 ? (
        <p className="px-3 pb-1 pt-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">
          Coming next
        </p>
      ) : null}
      {future.map((item) => (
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
  );
}
