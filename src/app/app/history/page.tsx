"use client";

import { useEffect, useState, useMemo } from "react";
import AppShell from "@/components/AppShell";

type EntryRow = {
  id: string;
  category: string;
  hours: number;
  description: string | null;
};

type SessionRow = {
  id: string;
  checkInAt: string;
  checkOutAt: string | null;
  isCompleted: boolean;
  distractionWarnings: number;
  distractionMinutes: number;
  entries: EntryRow[];
};

const CATEGORY_LABEL: Record<string, string> = {
  EXPLORED: "Explored",
  LEARNED: "Learned",
  DEVELOPED: "Developed",
  ON_REST: "On Rest",
};

const CATEGORY_COLORS: Record<string, string> = {
  EXPLORED: "#5b8fd9",
  LEARNED: "#c98fd9",
  DEVELOPED: "#e8a23d",
  ON_REST: "#7fa86f",
};

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState<SessionRow | null>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [expandedSessions, setExpandedSessions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/history")
      .then((r) => r.json())
      .then((d) => {
        setSessions(d.sessions ?? []);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  function triggerPrint(session: SessionRow, e: React.MouseEvent) {
    e.stopPropagation(); // Avoid triggering card toggle
    setPrinting(session);
    setTimeout(() => {
      window.print();
      setPrinting(null);
    }, 50);
  }

  function toggleExpand(sessionId: string) {
    setExpandedSessions((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  }

  // Filter sessions based on search query (matching notes or category name) and selected category dropdown
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      // Category selection match
      const categoryMatch =
        selectedCategory === "ALL" ||
        s.entries.some((entry) => entry.category === selectedCategory);

      // Search Query match
      const query = searchQuery.trim().toLowerCase();
      const textMatch =
        !query ||
        s.entries.some(
          (entry) =>
            entry.description?.toLowerCase().includes(query) ||
            CATEGORY_LABEL[entry.category]?.toLowerCase().includes(query)
        ) ||
        new Date(s.checkInAt)
          .toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
          .toLowerCase()
          .includes(query);

      return categoryMatch && textMatch;
    });
  }, [sessions, selectedCategory, searchQuery]);

  return (
    <AppShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text">Timesheet History</h1>
          <p className="text-text-muted text-sm mt-1">
            Browse and filter your completed timesheets and work logs.
          </p>
        </div>

        {/* Filters Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Category Filter Select */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-surface-2 border border-line rounded-lg text-xs font-semibold px-3 py-2 text-text outline-none cursor-pointer pr-8 appearance-none w-full sm:w-40"
            >
              <option value="ALL">All Categories</option>
              <option value="DEVELOPED">Developed</option>
              <option value="LEARNED">Learned</option>
              <option value="EXPLORED">Explored</option>
              <option value="ON_REST">On Rest</option>
            </select>
            <div className="absolute right-2.5 top-2.5 pointer-events-none text-text-muted">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 bg-surface-2 border border-line rounded-lg px-3 py-2 pl-9 text-xs outline-none focus:border-amber text-text transition"
            />
            <div className="absolute left-3 top-2.5 text-text-muted">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="border border-line rounded-lg p-5 h-20 bg-surface-2/10 animate-pulse" />
          ))}
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="border border-dashed border-line rounded-xl p-10 text-center bg-surface-2/5">
          <svg className="w-10 h-10 mx-auto text-text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-text-muted text-sm font-medium">No sessions match your search criteria.</p>
          <p className="text-text-muted text-xs mt-1">Try resetting your filters or start a new check-in session.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((s) => {
            const isExpanded = !!expandedSessions[s.id];
            const totalSessionHours = s.entries.reduce((sum, e) => sum + e.hours, 0);

            return (
              <div
                key={s.id}
                onClick={() => toggleExpand(s.id)}
                className={`border rounded-xl bg-surface-2/10 hover:bg-surface-2/20 transition-all cursor-pointer overflow-hidden ${
                  isExpanded ? "border-amber/50 ring-1 ring-amber/20" : "border-line"
                }`}
              >
                {/* Header Row */}
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Calendar Badge Icon */}
                    <div className="w-10 h-10 rounded-lg bg-surface border border-line flex flex-col items-center justify-center shrink-0">
                      <span className="text-[9px] uppercase font-bold text-amber font-mono">
                        {new Date(s.checkInAt).toLocaleDateString(undefined, { weekday: "short" })}
                      </span>
                      <span className="text-sm font-bold text-text -mt-0.5">
                        {new Date(s.checkInAt).getDate()}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-mono text-sm font-bold text-text">
                        {new Date(s.checkInAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </h4>
                      <p className="text-text-muted text-xs mt-0.5 flex items-center gap-1.5">
                        {s.isCompleted ? (
                          <>
                            <span>Checked out {new Date(s.checkOutAt!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span>·</span>
                            <span>{totalSessionHours.toFixed(2)}h Logged</span>
                          </>
                        ) : (
                          <span className="text-amber font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber animate-ping" />
                            In Progress...
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Warning Metrics & Badge Summaries */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Distraction warnings badge */}
                    {s.isCompleted && (
                      s.distractionWarnings === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft/10 border border-sage/20 px-2 py-0.5 text-[10px] font-semibold text-sage font-mono">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          Focused
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-soft/10 border border-rose/20 px-2 py-0.5 text-[10px] font-semibold text-rose font-mono">
                          ⚠️ {s.distractionWarnings} Warn
                        </span>
                      )
                    )}

                    {/* Category breakdowns inside small badges */}
                    <div className="hidden md:flex items-center gap-1.5">
                      {s.entries.map((e, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg bg-surface border border-line px-2 py-1 text-[10px] font-mono text-text flex items-center gap-1"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: CATEGORY_COLORS[e.category] }}
                          />
                          {CATEGORY_LABEL[e.category]} {e.hours.toFixed(2)}h
                        </span>
                      ))}
                    </div>

                    {/* Action buttons / chevron */}
                    <div className="flex items-center gap-2">
                      {s.isCompleted && (
                        <button
                          onClick={(e) => triggerPrint(s, e)}
                          className="text-[11px] border border-line rounded-lg px-2.5 py-1.5 hover:bg-surface text-text-muted hover:text-text transition flex items-center gap-1 cursor-pointer"
                          title="Export PDF / Print"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                          </svg>
                          Print
                        </button>
                      )}
                      <div className={`text-text-muted transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Section (Activity Grid Detail) */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-line/50 bg-surface/20">
                    <h5 className="text-[11px] font-mono uppercase tracking-wider text-text-muted mb-2 font-semibold">
                      Logged Activities
                    </h5>

                    {s.entries.length === 0 ? (
                      <p className="text-xs text-text-muted italic py-1">No activities logged for this session.</p>
                    ) : (
                      <div className="border border-line rounded-lg overflow-hidden bg-bg/40 divide-y divide-line">
                        <div className="grid grid-cols-[130px_1fr_80px] bg-surface text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold p-2">
                          <div>Category</div>
                          <div>Activity notes</div>
                          <div className="text-right">Hours</div>
                        </div>

                        {s.entries.map((e, index) => (
                          <div
                            key={e.id || index}
                            className="grid grid-cols-[130px_1fr_80px] items-center text-xs p-2.5 font-medium hover:bg-surface-2/20 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: CATEGORY_COLORS[e.category] }}
                              />
                              <span className="text-text">{CATEGORY_LABEL[e.category]}</span>
                            </div>
                            <div className="text-text-muted">
                              {e.description || <span className="italic text-line font-normal">No details provided</span>}
                            </div>
                            <div className="font-mono text-right text-text">{e.hours.toFixed(2)}h</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bottom Session Summary Stats */}
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line/40 pt-3 text-[11px] font-mono text-text-muted">
                      <span>Check-in: <strong className="text-text">{new Date(s.checkInAt).toLocaleTimeString()}</strong></span>
                      {s.checkOutAt && (
                        <span>Check-out: <strong className="text-text">{new Date(s.checkOutAt).toLocaleTimeString()}</strong></span>
                      )}
                      <span>Distraction warnings: <strong className={s.distractionWarnings > 0 ? "text-rose" : "text-sage"}>{s.distractionWarnings}</strong> ({s.distractionMinutes} min off-tab)</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* PDF/Print Overlay */}
      {printing && (
        <div id="print-area" className="hidden print:block p-10 font-sans">
          <div className="flex justify-between items-baseline border-b-2 border-black pb-4 mb-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">FocusSheet Log Report</h1>
              <p className="text-sm text-gray-500 mt-1">Generated daily timesheet export</p>
            </div>
            <div className="text-right">
              <span className="text-sm font-mono font-semibold">
                {new Date(printing.checkInAt).toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4 text-xs font-mono">
            <div>
              <p><span className="text-gray-500">Checked In:</span> {new Date(printing.checkInAt).toLocaleTimeString()}</p>
              {printing.checkOutAt && (
                <p><span className="text-gray-500">Checked Out:</span> {new Date(printing.checkOutAt).toLocaleTimeString()}</p>
              )}
            </div>
            <div className="text-right">
              <p><span className="text-gray-500">Distraction warnings:</span> {printing.distractionWarnings}</p>
              <p><span className="text-gray-500">Total off-tab duration:</span> {printing.distractionMinutes} minutes</p>
            </div>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-black font-semibold text-gray-600 text-left">
                <th className="py-2.5 w-1/4">Category</th>
                <th className="py-2.5 w-2/3">Activity Notes / Description</th>
                <th className="py-2.5 text-right w-1/12">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {printing.entries.map((e, i) => (
                <tr key={i} className="text-gray-700">
                  <td className="py-2 font-medium">{CATEGORY_LABEL[e.category]}</td>
                  <td className="py-2 text-gray-500">{e.description || "—"}</td>
                  <td className="py-2 text-right font-mono font-semibold">{e.hours.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-black font-bold">
                <td className="py-3" colSpan={2}>Total Focus Logged</td>
                <td className="py-3 text-right font-mono">
                  {printing.entries.reduce((sum, e) => sum + e.hours, 0).toFixed(2)}h
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </AppShell>
  );
}
