"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

type Stats = {
  period: string;
  categoryTotals: Record<string, number>;
  totalDistractionMinutes: number;
  totalDistractionWarnings: number;
  daysLogged: number;
  avgDistractionMinutesPerDay: number;
};

const PERIODS = [
  { key: "day", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
];

const CATEGORY_LABEL: Record<string, string> = {
  EXPLORED: "Explored",
  LEARNED: "Learned",
  DEVELOPED: "Developed",
  ON_REST: "On Rest",
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("week");
  const [stats, setStats] = useState<Stats | null>(null);
  const [printMode, setPrintMode] = useState(false);
  const loading = !stats || stats.period !== period;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/stats?period=${period}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setStats(d);
      })
      .catch((e) => {
        console.error(e);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const chartData = stats
    ? Object.entries(stats.categoryTotals).map(([k, v]) => ({
        name: CATEGORY_LABEL[k],
        hours: v,
      }))
    : [];

  function handlePrint() {
    setPrintMode(true);
    setTimeout(() => {
      window.print();
      setPrintMode(false);
    }, 50);
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-text">Activity Insights</h1>
          <p className="text-text-muted text-sm mt-1">
            Analyze your focus statistics, distractions, and category distributions.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-3">
          <div className="flex border border-line rounded-lg overflow-hidden bg-surface-2/20 p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  period === p.key
                    ? "bg-amber text-ink shadow-sm"
                    : "text-text-muted hover:text-text hover:bg-surface-2/40"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            onClick={handlePrint}
            className="text-xs font-semibold border border-line rounded-lg px-3.5 py-2 hover:bg-surface-2/30 text-text-muted hover:text-text transition flex items-center gap-1.5 cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Export PDF
          </button>
        </div>
      </div>

      {loading || !stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="border border-line rounded-xl p-5 h-20 bg-surface-2/10" />
            ))}
          </div>
          <div className="border border-line rounded-xl p-5 h-72 bg-surface-2/10 animate-pulse" />
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <StatCard
              label="Days Logged"
              value={String(stats.daysLogged)}
              description="completed days"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              }
            />
            <StatCard
              label="Avg Distraction"
              value={`${stats.avgDistractionMinutesPerDay.toFixed(0)} min`}
              description="per logged day"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
              danger={stats.avgDistractionMinutesPerDay > 15}
            />
            <StatCard
              label="Warnings"
              value={String(stats.totalDistractionWarnings)}
              description="tab away counts"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              }
              danger={stats.totalDistractionWarnings > 0}
            />
            <StatCard
              label="Learning Focus"
              value={`${(
                (stats.categoryTotals.EXPLORED ?? 0) +
                (stats.categoryTotals.LEARNED ?? 0)
              ).toFixed(1)}h`}
              description="explored + learned"
              icon={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              }
              accent
            />
          </div>

          {/* Bar Chart Panel */}
          <div className="border border-line rounded-2xl p-6 h-80 bg-surface-2/10 shadow-sm relative">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-text-muted mb-4">
              Focus Hour Allocation by Category
            </h4>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={chartData}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8a23d" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#e8a23d" stopOpacity={0.15} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(232, 162, 61, 0.04)" }}
                  contentStyle={{
                    background: "rgba(28, 33, 40, 0.95)",
                    border: "1px solid var(--line)",
                    borderRadius: 12,
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.4)",
                    color: "var(--text)",
                    backdropFilter: "blur(4px)",
                  }}
                />
                <Bar dataKey="hours" fill="url(#barGradient)" radius={[6, 6, 0, 0]} barSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Print PDF Template */}
      {printMode && stats && (
        <div id="print-area" className="hidden print:block p-10 font-sans">
          <div className="flex justify-between items-baseline border-b-2 border-black pb-4 mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">FocusSheet Insights Report</h1>
              <p className="text-sm text-gray-500 mt-1">
                Period: {PERIODS.find((p) => p.key === period)?.label}
              </p>
            </div>
            <div className="text-right">
              <span className="text-sm text-gray-500 font-mono">
                Date generated: {new Date().toLocaleDateString()}
              </span>
            </div>
          </div>

          <table className="w-full text-sm border-collapse mb-8">
            <tbody>
              <tr className="border-b border-gray-300">
                <td className="py-2.5 text-gray-500 font-medium">Days Logged</td>
                <td className="py-2.5 text-right font-bold text-gray-800">{stats.daysLogged}</td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2.5 text-gray-500 font-medium">Average Distraction duration / day</td>
                <td className="py-2.5 text-right font-bold text-gray-800">
                  {stats.avgDistractionMinutesPerDay.toFixed(0)} min
                </td>
              </tr>
              <tr className="border-b border-gray-300">
                <td className="py-2.5 text-gray-500 font-medium">Total distraction warnings</td>
                <td className="py-2.5 text-right font-bold text-gray-800">{stats.totalDistractionWarnings}</td>
              </tr>
            </tbody>
          </table>

          <h3 className="text-lg font-bold border-b border-gray-400 pb-2 mb-4">Focus distribution by Category</h3>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-black font-semibold text-gray-600 text-left">
                <th className="py-2">Category</th>
                <th className="py-2 text-right">Logged focus hours</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(stats.categoryTotals).map(([k, v]) => (
                <tr key={k} className="border-b border-gray-200 text-gray-700">
                  <td className="py-2.5 font-medium">{CATEGORY_LABEL[k]}</td>
                  <td className="py-2.5 text-right font-mono font-semibold">{v.toFixed(2)}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  description,
  icon,
  danger,
  accent,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  danger?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="border border-line rounded-xl p-5 bg-surface-2/15 hover:bg-surface-2/25 transition-all flex flex-col justify-between relative overflow-hidden group">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-semibold">
          {label}
        </span>
        <div
          className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
            danger
              ? "bg-rose-soft/10 border-rose/30 text-rose"
              : accent
              ? "bg-amber-soft/15 border-amber/30 text-amber"
              : "bg-surface border-line text-text-muted"
          }`}
        >
          {icon}
        </div>
      </div>
      <div>
        <p className="text-2xl font-display font-black text-text mt-1">{value}</p>
        <p className="text-[10px] text-text-muted mt-1 leading-none">{description}</p>
      </div>
    </div>
  );
}
