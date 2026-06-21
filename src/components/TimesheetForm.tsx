"use client";

import { useMemo, useState } from "react";

const CATEGORIES = [
  { key: "DEVELOPED", label: "Developed", color: "#e8a23d" },
  { key: "LEARNED", label: "Learned", color: "#c98fd9" },
  { key: "EXPLORED", label: "Explored", color: "#5b8fd9" },
  { key: "ON_REST", label: "On Rest", color: "#7fa86f" },
] as const;

type TimesheetRow = {
  id: string;
  category: string;
  description: string;
  hours: string;
};

export default function TimesheetForm({
  onSubmit,
  onCancel,
  submitting,
  error,
}: {
  onSubmit: (
    entries: { category: string; hours: number; description: string }[]
  ) => void;
  onCancel: () => void;
  submitting: boolean;
  error: string | null;
}) {
  // Initialize with a single pre-populated row of 7 hours to make checkout fast for single-task days.
  const [rows, setRows] = useState<TimesheetRow[]>([
    {
      id: "initial-row",
      category: "DEVELOPED",
      description: "",
      hours: "7.00",
    },
  ]);

  const total = useMemo(() => {
    return rows.reduce((sum, r) => sum + (parseFloat(r.hours) || 0), 0);
  }, [rows]);

  const valid = Math.abs(total - 7.00) < 0.01;

  function addRow() {
    setRows([
      ...rows,
      {
        id: Math.random().toString(36).substring(2, 9),
        category: "DEVELOPED",
        description: "",
        hours: "",
      },
    ]);
  }

  function deleteRow(id: string) {
    if (rows.length === 1) {
      // Don't delete the last remaining row, just clear it
      setRows([{ id: "initial-row", category: "DEVELOPED", description: "", hours: "" }]);
      return;
    }
    setRows(rows.filter((r) => r.id !== id));
  }

  function updateRow(id: string, field: keyof TimesheetRow, value: string) {
    setRows(
      rows.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;

    // Filter out rows with zero or invalid hours
    const entries = rows
      .map((r) => ({
        category: r.category,
        hours: parseFloat(r.hours) || 0,
        description: r.description.trim(),
      }))
      .filter((e) => e.hours > 0);

    onSubmit(entries);
  }

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-opacity duration-300">
      <div className="bg-surface border border-line rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-line">
          <h2 className="font-display text-2xl mb-1 text-text">Timesheet Activities</h2>
          <p className="text-text-muted text-sm">
            Log your daily activities. To check out, your logged timesheet hours must sum to exactly <strong className="text-amber font-mono">7.00 hours</strong>.
          </p>
        </div>

        {/* Form Container (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Timesheet Grid */}
            <div className="border border-line rounded-lg overflow-hidden bg-bg/50">
              <div className="grid grid-cols-[160px_1fr_100px_48px] bg-surface-2 border-b border-line text-xs font-mono uppercase tracking-wider text-text-muted font-semibold">
                <div className="p-3">Category</div>
                <div className="p-3">Activity Notes / Description</div>
                <div className="p-3 text-right">Hours</div>
                <div className="p-3 text-center"></div>
              </div>

              <div className="divide-y divide-line">
                {rows.map((row, idx) => {
                  const currentCategoryObj = CATEGORIES.find(c => c.key === row.category);
                  return (
                    <div
                      key={row.id}
                      className="grid grid-cols-[160px_1fr_100px_48px] items-center hover:bg-surface-2/20 transition-colors"
                    >
                      {/* Category Selector */}
                      <div className="p-2 relative flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: currentCategoryObj?.color || "#5b8fd9" }}
                        />
                        <select
                          value={row.category}
                          onChange={(e) => updateRow(row.id, "category", e.target.value)}
                          className="w-full bg-transparent text-sm text-text font-medium outline-none cursor-pointer pr-4 appearance-none"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c.key} value={c.key} className="bg-surface text-text">
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <div className="absolute right-3 pointer-events-none text-text-muted">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>

                      {/* Description Input */}
                      <div className="p-2 border-l border-line">
                        <input
                          type="text"
                          placeholder="What did you work on? (e.g. Worked on login layout)"
                          value={row.description}
                          onChange={(e) => updateRow(row.id, "description", e.target.value)}
                          className="w-full bg-transparent border-0 text-sm text-text outline-none px-2 py-1.5 focus:bg-bg/40 rounded transition"
                        />
                      </div>

                      {/* Hours Input */}
                      <div className="p-2 border-l border-line">
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="7"
                          placeholder="0.00"
                          value={row.hours}
                          onChange={(e) => updateRow(row.id, "hours", e.target.value)}
                          className="w-full bg-transparent text-sm text-text font-mono text-right outline-none px-2 py-1.5 rounded focus:bg-bg/40 focus:text-amber transition"
                        />
                      </div>

                      {/* Action Delete button */}
                      <div className="p-2 border-l border-line flex justify-center">
                        <button
                          type="button"
                          onClick={() => deleteRow(row.id)}
                          className="text-text-muted hover:text-rose p-1.5 rounded-md hover:bg-rose-soft/10 transition"
                          title="Delete Row"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add Row Button */}
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-2 text-xs font-semibold text-amber hover:text-amber/80 border border-amber/30 hover:border-amber/60 rounded-lg px-4 py-2 hover:bg-amber-soft/5 transition"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Activity Row
              </button>

              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRows([{ id: "initial-row", category: "DEVELOPED", description: "", hours: "" }])}
                  className="text-xs font-semibold text-text-muted hover:text-rose transition"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Footer & Validation */}
          <div className="p-6 border-t border-line bg-surface-2/40 space-y-4">
            <div className="flex items-center justify-between">
              {/* Total Hours Badge */}
              <div className="flex items-center gap-3">
                <div
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-sm font-semibold transition-all duration-300 ${
                    valid
                      ? "bg-sage/10 border border-sage/30 text-sage shadow-[0_0_12px_rgba(127,168,111,0.15)]"
                      : "bg-amber/10 border border-amber/30 text-amber"
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    {valid ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    )}
                  </svg>
                  <span>Total Logged: {total.toFixed(2)} / 7.00 hrs</span>
                </div>

                {!valid && (
                  <span className="text-xs text-text-muted hidden md:inline">
                    {total < 7
                      ? `(${ (7 - total).toFixed(2) } hours remaining)`
                      : `(${ (total - 7).toFixed(2) } hours over limit)`}
                  </span>
                )}
              </div>

              {/* Status Message */}
              <div>
                {valid ? (
                  <span className="text-xs text-sage font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage animate-ping" />
                    Perfect logic. Ready for checkout!
                  </span>
                ) : (
                  <span className="text-xs text-amber font-medium">
                    Adjust hours to equal exactly 7.00
                  </span>
                )}
              </div>
            </div>

            {error && (
              <div className="bg-rose-soft/10 border border-rose/30 text-rose rounded-lg px-4 py-2.5 text-sm flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-lg border border-line py-3 text-sm font-semibold hover:bg-surface-2 transition text-text-muted hover:text-text cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!valid || submitting}
                className="flex-1 rounded-lg bg-amber text-ink font-bold py-3 text-sm hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer"
              >
                {submitting ? "Checking out…" : "Confirm & Check Out"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
