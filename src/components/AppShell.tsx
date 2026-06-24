"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const NAV = [
  { href: "/app/dashboard", label: "Dashboard" },
  { href: "/app/timer", label: "Timer" },
  { href: "/app/history", label: "History" },
  { href: "/app/leaderboard", label: "Leaderboard" },
  { href: "/app/analytics", label: "Analytics" },
  { href: "/app/friends", label: "Friends" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useSession();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-bg/85 backdrop-blur-md border-b border-line/60">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <span className="font-display text-lg tracking-tight select-none">
              Focus<span className="text-amber">Sheet</span>
            </span>
            <nav className="hidden sm:flex items-center gap-1.5">
              {NAV.map((n) => {
                const isActive = pathname === n.href;
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 border ${
                      isActive
                        ? "bg-surface-2 text-text border-line/80 shadow-md"
                        : "text-text-muted hover:text-text hover:bg-surface/40 border-transparent"
                    }`}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted font-mono hidden sm:inline-block bg-surface-2/40 px-2.5 py-1 rounded-md border border-line/40">
              {data?.user?.name}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-xs text-text-muted hover:text-rose transition px-2 py-1 rounded hover:bg-rose-soft/10 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
        <nav className="sm:hidden flex border-t border-line/60 bg-bg/90 backdrop-blur-md">
          {NAV.map((n) => {
            const isActive = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex-1 text-center py-3 text-[11px] font-bold tracking-wider transition ${
                  isActive ? "text-amber border-t border-amber" : "text-text-muted"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
}
