import Link from "next/link";

export function CascadeMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="4" width="22" height="6.5" rx="3.25" fill="url(#cg1)" />
      <rect x="8.5" y="12.75" width="18.5" height="6.5" rx="3.25" fill="url(#cg2)" />
      <rect x="12" y="21.5" width="15" height="6.5" rx="3.25" fill="url(#cg3)" />
      <defs>
        <linearGradient id="cg1" x1="5" y1="4" x2="27" y2="10.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="cg2" x1="8.5" y1="12.75" x2="27" y2="19.25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="cg3" x1="12" y1="21.5" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBBF24" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo({
  href = "/",
  tone = "dark",
  className = "",
}: {
  href?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 ${className}`}>
      <CascadeMark className="h-8 w-8 shrink-0" />
      <span
        className={`text-[19px] font-bold tracking-tight ${
          tone === "light" ? "text-white" : "text-ink-900"
        }`}
      >
        Cascade
      </span>
    </Link>
  );
}
