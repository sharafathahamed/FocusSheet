"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type Milestone = {
  id: string;
  type: string;
  title: string;
  description: string;
  category: string | null;
  achievedAt: string;
};

const BADGE_DESCRIPTIONS: Record<string, { title: string; hint: string; iconType: string }> = {
  FIRST_DAY: { title: "First Day Logged", hint: "Complete your first full 7-hour focus day.", iconType: "check" },
  ONE_WEEK_STREAK: { title: "One Week Strong", hint: "Check in and complete 7 days in a row.", iconType: "streak" },
  ONE_MONTH_STREAK: { title: "One Month Strong", hint: "Check in and complete 30 days in a row.", iconType: "trophy" },
  DISTRACTION_FREE_DAY: { title: "Laser Focused", hint: "Complete a full 7-hour day with 0 distraction warnings.", iconType: "focus" },
  DISTRACTION_FREE_WEEK: { title: "Iron Focus", hint: "7 consecutive completed days with 0 distraction warnings.", iconType: "shield" },
  CATEGORY_EXPLORED_50: { title: "50h Explored", hint: "Log 50 cumulative hours exploring new technologies.", iconType: "explored_50" },
  CATEGORY_LEARNED_50: { title: "50h Learned", hint: "Log 50 cumulative hours learning or reading docs.", iconType: "learned_50" },
  CATEGORY_DEVELOPED_50: { title: "50h Developed", hint: "Log 50 cumulative hours writing code and building.", iconType: "developed_50" },
  CATEGORY_EXPLORED_100: { title: "100h Explored", hint: "Log 100 cumulative hours exploring new tech.", iconType: "explored_100" },
  CATEGORY_LEARNED_100: { title: "100h Learned", hint: "Log 100 cumulative hours reading & researching.", iconType: "learned_100" },
  CATEGORY_DEVELOPED_100: { title: "100h Developed", hint: "Log 100 cumulative hours writing production code.", iconType: "developed_100" },
};

const CATEGORIES = [
  { key: "DEVELOPED", label: "Developed", color: "#e8a23d" },
  { key: "LEARNED", label: "Learned", color: "#c98fd9" },
  { key: "EXPLORED", label: "Explored", color: "#5b8fd9" },
  { key: "ON_REST", label: "On Rest", color: "#7fa86f" },
] as const;

export default function LeaderboardPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/milestones")
      .then((r) => r.json())
      .then((d) => {
        setMilestones(d.milestones ?? []);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  const earnedTypes = new Set(milestones.map((m) => m.type));
  const byCategory: Record<string, number> = {};
  for (const m of milestones) {
    if (m.category) byCategory[m.category] = (byCategory[m.category] ?? 0) + 1;
  }

  // Helper to render beautiful vector SVG icons for badges
  function renderBadgeIcon(iconType: string, earned: boolean) {
    const strokeColor = earned ? "currentColor" : "#4a5568";
    const fillColor = earned ? "rgba(232, 162, 61, 0.1)" : "none";

    switch (iconType) {
      case "check":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        );
      case "streak":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      case "trophy":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h2m10 4a2 2 0 110-4h-2" />
          </svg>
        );
      case "focus":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        );
      case "shield":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        );
      case "developed_50":
      case "developed_100":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        );
      case "learned_50":
      case "learned_100":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        );
      case "explored_50":
      case "explored_100":
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        );
      default:
        return (
          <svg className="w-8 h-8" fill={fillColor} viewBox="0 0 24 24" stroke={strokeColor} strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        );
    }
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-text">Leaderboard & Achievements</h1>
        <p className="text-text-muted text-sm mt-1">
          Complete focus sessions, stay distraction-free, and unlock badges to validate your hard work.
        </p>
      </div>

      {/* Categories Summaries Stats */}
      {!loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
          {CATEGORIES.map((c) => {
            const count = byCategory[c.key] ?? 0;
            return (
              <div
                key={c.key}
                className="border border-line rounded-xl p-5 bg-surface-2/15 hover:bg-surface-2/25 transition-all flex flex-col relative overflow-hidden group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-semibold">
                    {c.label} Badges
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 group-hover:scale-125 transition-transform"
                    style={{ backgroundColor: c.color }}
                  />
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-display font-black text-text">{count}</span>
                  <span className="text-xs text-text-muted">unlocked</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Grid of Badges */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="border border-line rounded-xl p-6 h-28 bg-surface-2/10 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(BADGE_DESCRIPTIONS).map(([type, b]) => {
            const earned = earnedTypes.has(type);
            const m = milestones.find((x) => x.type === type);

            return (
              <div
                key={type}
                className={`border rounded-xl p-5 relative overflow-hidden transition-all duration-300 flex items-start gap-4 ${
                  earned
                    ? "border-amber/50 bg-amber-soft/5 hover:border-amber hover:shadow-[0_0_15px_rgba(232,162,61,0.1)] group hover:-translate-y-0.5"
                    : "border-line bg-surface-2/5 opacity-55 hover:opacity-75"
                }`}
              >
                {/* Colored border stripe on the left for earned badges */}
                {earned && <div className="absolute top-0 bottom-0 left-0 w-1 bg-amber" />}

                {/* Badge Icon circle */}
                <div
                  className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    earned
                      ? "border-amber/30 bg-amber/5 text-amber"
                      : "border-line bg-bg text-text-muted"
                  }`}
                >
                  {renderBadgeIcon(b.iconType, earned)}
                </div>

                {/* Badge details */}
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-bold truncate ${earned ? "text-text" : "text-text-muted"}`}>
                    {b.title}
                  </h4>
                  <p className="text-text-muted text-[11px] leading-relaxed mt-1">
                    {earned ? m?.description : b.hint}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-[10px] font-mono text-text-muted">
                    {earned ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-sage shrink-0" />
                        <span className="text-sage font-semibold">
                          Earned {new Date(m!.achievedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-line shrink-0" />
                        <span>Locked</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
