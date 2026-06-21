"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PunchDial from "@/components/PunchDial";
import TimesheetForm from "@/components/TimesheetForm";
import { useDistractionTracker } from "@/lib/useDistractionTracker";

type ActiveSession = {
  id: string;
  checkInAt: string;
  elapsedHours: number;
  canCheckOut: boolean;
  minCheckInHours: number;
  distractionWarnings: number;
  distractionMinutes: number;
  awayStreakMinutes: number;
} | null;

export default function DashboardPage() {
  const [active, setActive] = useState<ActiveSession>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [newBadges, setNewBadges] = useState<{ title: string }[]>([]);
  const [liveElapsedHours, setLiveElapsedHours] = useState<number>(0);

  // Stats for the quick cards (fetched on mount or session changes)
  const [quickStats, setQuickStats] = useState<{
    daysLogged: number;
    avgDistraction: number;
    badgeCount: number;
  }>({ daysLogged: 0, avgDistraction: 0, badgeCount: 0 });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/session");
      const data = await res.json();
      setActive(data.active);
      setLoading(false);
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  }, []);

  // Fetch quick overview stats for productivity motivation
  const fetchOverviewStats = useCallback(async () => {
    try {
      const [statsRes, milestonesRes] = await Promise.all([
        fetch("/api/stats?period=week"),
        fetch("/api/milestones")
      ]);
      if (statsRes.ok && milestonesRes.ok) {
        const statsData = await statsRes.json();
        const milestonesData = await milestonesRes.json();
        setQuickStats({
          daysLogged: statsData.daysLogged ?? 0,
          avgDistraction: statsData.avgDistractionMinutesPerDay ?? 0,
          badgeCount: milestonesData.milestones?.length ?? 0
        });
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    refresh();
    fetchOverviewStats();
    const interval = setInterval(() => {
      refresh();
    }, 30_000);
    return () => clearInterval(interval);
  }, [refresh, fetchOverviewStats]);

  // Client-side precise live ticker
  useEffect(() => {
    if (!active) {
      setLiveElapsedHours(0);
      return;
    }

    const start = new Date(active.checkInAt).getTime();
    const updateTimer = () => {
      const diffMs = Date.now() - start;
      const diffHours = diffMs / (1000 * 60 * 60);
      setLiveElapsedHours(diffHours);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [active]);

  useDistractionTracker(!!active, () => {
    setToast(
      "You've been off-task on this tab for 30+ minutes while checked in. Get back to it!"
    );
    setTimeout(() => setToast(null), 8000);
  });

  async function handleCheckIn() {
    setLoading(true);
    const res = await fetch("/api/checkin", { method: "POST" });
    if (res.ok) {
      await refresh();
      fetchOverviewStats();
    } else {
      setLoading(false);
    }
  }

  async function handleCheckoutSubmit(
    entries: { category: string; hours: number; description: string }[]
  ) {
    setSubmitting(true);
    setFormError(null);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setFormError(data.error);
      return;
    }
    setShowForm(false);
    if (data.newlyAwarded?.length) setNewBadges(data.newlyAwarded);
    await refresh();
    fetchOverviewStats();
  }

  const goalHours = active?.minCheckInHours ?? 7;
  const isReady = active ? (active.canCheckOut || liveElapsedHours >= goalHours) : false;

  const state: "idle" | "active" | "ready" = !active
    ? "idle"
    : isReady
    ? "ready"
    : "active";

  // Detailed ticking duration & countdown formatters
  const diffMs = active ? Math.max(0, Date.now() - new Date(active.checkInAt).getTime()) : 0;
  const elapsedSecTotal = Math.floor(diffMs / 1000);
  const elapsedH = Math.floor(elapsedSecTotal / 3600);
  const elapsedM = Math.floor((elapsedSecTotal % 3600) / 60);
  const elapsedS = elapsedSecTotal % 60;
  const tickingDurationStr = `${String(elapsedH).padStart(2, "0")}:${String(elapsedM).padStart(2, "0")}:${String(elapsedS).padStart(2, "0")}`;

  const goalMs = goalHours * 3600 * 1000;
  const remainingSecTotal = Math.max(0, Math.ceil((goalMs - diffMs) / 1000));
  const remainingH = Math.floor(remainingSecTotal / 3600);
  const remainingM = Math.floor((remainingSecTotal % 3600) / 60);
  const remainingS = remainingSecTotal % 60;
  const remainingStr = isReady ? "00:00:00" : `${String(remainingH).padStart(2, "0")}:${String(remainingM).padStart(2, "0")}:${String(remainingS).padStart(2, "0")}`;

  const showBlink = elapsedS % 2 === 0;

  return (
    <AppShell>
      {toast && (
        <div className="fixed top-4 right-4 max-w-sm bg-rose-soft border border-rose text-text rounded-lg px-4 py-3 z-50 shadow-xl flex items-start gap-2 animate-bounce">
          <svg className="w-5 h-5 text-rose shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {newBadges.length > 0 && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-surface border border-line rounded-xl max-w-sm w-full p-6 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-amber" />
            <div className="text-amber mx-auto w-12 h-12 flex items-center justify-center bg-amber-soft/10 rounded-full mb-4 border border-amber/30">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <p className="text-xs text-amber font-semibold uppercase tracking-wider mb-1">
              Milestone Awarded!
            </p>
            {newBadges.map((b, i) => (
              <h3 key={i} className="font-display text-2xl font-bold mb-2 text-text">
                {b.title}
              </h3>
            ))}
            <p className="text-xs text-text-muted mb-6">
              You logged hours matching a new achievement milestone! Keep it up.
            </p>
            <button
              onClick={() => setNewBadges([])}
              className="w-full rounded-lg bg-amber text-ink font-bold py-2.5 hover:opacity-95 shadow-md transition cursor-pointer"
            >
              Excellent
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <TimesheetForm
          onSubmit={handleCheckoutSubmit}
          onCancel={() => setShowForm(false)}
          submitting={submitting}
          error={formError}
        />
      )}

      {/* Main Grid */}
      <div className="grid lg:grid-cols-[300px_1fr] gap-10 items-start">
        {/* Dial Section */}
        <div className="flex flex-col items-center bg-surface-2/20 border border-line rounded-2xl p-8 shadow-sm">
          <PunchDial
            elapsedHours={active ? liveElapsedHours : 0}
            goalHours={goalHours}
            state={loading ? "idle" : state}
          />

          {/* Dial Stats Summary */}
          {active && !loading && (
            <div className="w-full mt-6 space-y-3 border-t border-line/50 pt-5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-text-muted">Start Time</span>
                <span className="text-text font-semibold">
                  {new Date(active.checkInAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-xs font-mono">
                <span className="text-text-muted">Ticking Duration</span>
                <span className="text-amber font-bold">
                  {Math.floor(liveElapsedHours)}h{" "}
                  {Math.round((liveElapsedHours - Math.floor(liveElapsedHours)) * 60)}m
                </span>
              </div>
              <div className="flex justify-between text-xs font-mono">
                <span className="text-text-muted">Time Remaining</span>
                <span className={isReady ? "text-sage font-bold" : "text-text font-semibold"}>
                  {isReady ? "0h 0m (Ready)" : `${Math.floor(remainingSecTotal / 3600)}h ${Math.floor((remainingSecTotal % 3600) / 60)}m`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Content & Action Section */}
        <div className="space-y-6">
          
          {/* Checked-in Dashboard Grid Layout */}
          {active && !loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              
              {/* Main Checkout Control Card */}
              <div className="border border-line rounded-2xl p-6 bg-surface-2/15 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                <div className="absolute top-0 right-0 p-4">
                  {isReady ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-sage-soft/20 text-sage border border-sage/40 animate-pulse">
                      Ready to Submit
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-amber-soft/25 text-amber border border-amber/40">
                      Focus Active
                    </span>
                  )}
                </div>

                <div className="py-2">
                  <h1 className="font-display text-2xl font-bold mb-3 text-text">
                    {isReady ? "Goal Accomplished!" : "Focusing Hard..."}
                  </h1>
                  <p className="text-text-muted text-xs leading-relaxed mb-6">
                    You started this focus block at <span className="text-text font-semibold">{new Date(active.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>. Maintain concentration on this tab to log your honest activity records.
                  </p>
                </div>

                <button
                  onClick={() => setShowForm(true)}
                  disabled={!isReady}
                  className="w-full rounded-lg bg-amber text-ink font-bold px-6 py-3 hover:bg-amber/90 transition disabled:opacity-30 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2 cursor-pointer text-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {isReady ? "Complete Timesheet & Checkout" : `Unlocks in ${String(remainingH).padStart(2, "0")}:${String(remainingM).padStart(2, "0")}:${String(remainingS).padStart(2, "0")}`}
                </button>
              </div>

              {/* Premium Session Stats Card */}
              <div className="border border-line rounded-2xl p-6 bg-surface-2/15 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                <div className="flex items-center justify-between mb-3 border-b border-line/50 pb-2">
                  <h3 className="font-display text-xs font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber animate-ping" />
                    Session Performance
                  </h3>
                  <span className="text-[10px] font-mono text-text-muted">
                    Tab Tracker Live
                  </span>
                </div>

                {/* Performance Metrics */}
                <div className="grid grid-cols-2 gap-4 my-2">
                  <div>
                    <span className="text-[10px] text-text-muted font-mono block uppercase">Active Timer</span>
                    <span className="text-2xl font-mono font-bold text-text tabular-nums tracking-tight">
                      {String(elapsedH).padStart(2, "0")}
                      <span className={`transition-opacity duration-200 ${showBlink ? "opacity-100" : "opacity-25"} text-amber`}>:</span>
                      {String(elapsedM).padStart(2, "0")}
                      <span className={`transition-opacity duration-200 ${showBlink ? "opacity-100" : "opacity-25"} text-amber`}>:</span>
                      {String(elapsedS).padStart(2, "0")}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-text-muted font-mono block uppercase">To Checkout</span>
                    <span className={`text-2xl font-mono font-bold tabular-nums tracking-tight ${isReady ? "text-sage" : "text-text"}`}>
                      {remainingStr}
                    </span>
                  </div>
                </div>

                {/* Distraction Meter */}
                <div className="mt-3 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[10px] font-mono uppercase text-text-muted">Away Streak (30m Max)</span>
                    <span className="text-[10px] font-mono font-semibold text-text">
                      {active.awayStreakMinutes ?? 0}m
                    </span>
                  </div>
                  
                  {/* Progress bar */}
                  <div className="w-full bg-surface h-2.5 rounded-full overflow-hidden border border-line">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${
                        (active.awayStreakMinutes ?? 0) >= 20
                          ? "bg-rose animate-pulse"
                          : (active.awayStreakMinutes ?? 0) >= 10
                          ? "bg-amber"
                          : "bg-sage"
                      }`}
                      style={{ width: `${Math.min(100, (((active.awayStreakMinutes ?? 0) / 30) * 100))}%` }}
                    />
                  </div>

                  {/* Warning badges */}
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[10px] text-text-muted">Warnings Today:</span>
                    {active.distractionWarnings > 0 ? (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold bg-rose-soft/10 border border-rose/30 text-rose animate-pulse">
                        ⚠️ {active.distractionWarnings} Warnings
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold bg-sage-soft/10 border border-sage/30 text-sage">
                        ✨ 0 Warnings (Perfect Focus)
                      </span>
                    )}
                  </div>
                </div>

              </div>

            </div>
          ) : (
            /* Idle main card */
            <div className="border border-line rounded-2xl p-6 bg-surface-2/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-rose-soft/10 text-rose border border-rose/30">
                  Offline
                </span>
              </div>

              {loading ? (
                <div className="space-y-3 py-6">
                  <div className="h-6 w-32 bg-line rounded animate-pulse" />
                  <div className="h-4 w-64 bg-line rounded animate-pulse" />
                </div>
              ) : (
                <div className="py-2">
                  <h1 className="font-display text-3xl font-bold mb-3 text-text">Not checked in</h1>
                  <p className="text-text-muted text-sm leading-relaxed mb-6 max-w-xl">
                    Punch in to start today&apos;s <strong className="text-amber">7-hour</strong> focus session. 
                    Keep this tab active to track your session honestly. Once you reach 7 hours, you can 
                    check out by submitting a dynamic timesheet detailing what you built, explored, learned, or rested.
                  </p>
                  <button
                    onClick={handleCheckIn}
                    className="rounded-lg bg-amber text-ink font-bold px-6 py-3 hover:bg-amber/90 transition shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Check In Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick Metrics & Motivation Grid */}
          <div className="grid sm:grid-cols-3 gap-4">
            
            <div className="border border-line rounded-xl p-4 bg-surface-2/10 hover:bg-surface-2/15 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-surface border border-line text-text-muted">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <span className="text-text-muted text-[10px] font-mono block uppercase">Focus Days (Week)</span>
                <span className="text-xl font-display font-bold text-text">{quickStats.daysLogged} days</span>
              </div>
            </div>

            <div className="border border-line rounded-xl p-4 bg-surface-2/10 hover:bg-surface-2/15 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex items-center gap-3">
              <div className={`p-2 rounded-lg border ${quickStats.avgDistraction > 15 ? 'bg-rose-soft/10 border-rose/30 text-rose' : 'bg-surface border-line text-text-muted'}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span className="text-text-muted text-[10px] font-mono block uppercase">Avg Away-Time</span>
                <span className={`text-xl font-display font-bold ${quickStats.avgDistraction > 15 ? 'text-rose' : 'text-text'}`}>
                  {quickStats.avgDistraction.toFixed(0)} min
                </span>
              </div>
            </div>

            <div className="border border-line rounded-xl p-4 bg-surface-2/10 hover:bg-surface-2/15 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-soft/10 border border-amber/30 text-amber">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <span className="text-text-muted text-[10px] font-mono block uppercase">Badges Unlocked</span>
                <span className="text-xl font-display font-bold text-amber">{quickStats.badgeCount} earned</span>
              </div>
            </div>

          </div>

          {/* Productivity Banner */}
          <div className="border border-line/40 rounded-xl p-4 bg-bg/50 flex items-start gap-3">
            <div className="text-amber p-1.5 bg-amber-soft/10 border border-amber/30 rounded-lg shrink-0 mt-0.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h4 className="text-xs font-bold text-text uppercase tracking-wider mb-0.5">Focus Strategy</h4>
              <p className="text-text-muted text-xs leading-relaxed">
                Stay on this browser tab while executing your tasks. If you move away from the tab for more than 30 consecutive minutes, you will receive a distraction warning. Plan On Rest blocks directly into your timesheet checkout!
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
