import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cascade — calm command for messy incidents",
    template: "%s · Cascade",
  },
  description:
    "Cascade is a local-first incident management demo: auth, teams and role-based access on SQLite.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
