import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "CaseScraper Demo",
  description:
    "Cloud workflow that logs into a portal, walks sequential case numbers, extracts fields, and outputs a clean dataset.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur sticky top-0 z-10">
          <div className="mx-auto max-w-6xl px-6 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-accent shadow-[0_0_10px_2px_rgba(34,211,238,0.6)]" />
              <span className="font-semibold tracking-tight">
                CaseScraper
              </span>
              <span className="text-xs text-slate-500 ml-2">demo</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-slate-400">
              <Link href="/" className="hover:text-slate-100">
                Dashboard
              </Link>
              <Link
                href="/mock-portal/login"
                className="hover:text-slate-100"
              >
                Mock Portal
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-6 py-8 text-xs text-slate-500">
          Self-contained demo. Login + 2FA + scraping run against a fake portal
          rendered in this app — swap in real target URL & credentials during
          engagement.
        </footer>
      </body>
    </html>
  );
}
