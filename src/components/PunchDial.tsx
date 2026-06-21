"use client";

const SIZE = 220;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export default function PunchDial({
  elapsedHours,
  goalHours,
  state,
}: {
  elapsedHours: number;
  goalHours: number;
  state: "idle" | "active" | "ready" | "done";
}) {
  const progress = Math.min(elapsedHours / goalHours, 1);
  const offset = CIRC * (1 - progress);
  const h = Math.floor(elapsedHours);
  const m = Math.round((elapsedHours - h) * 60);

  const color =
    state === "done"
      ? "var(--sage)"
      : state === "ready"
      ? "var(--sage)"
      : state === "active"
      ? "var(--amber)"
      : "var(--text-muted)";

  return (
    <div className="relative" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} className="-rotate-90">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--line)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.3s" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-4xl tabular-nums">
          {String(h).padStart(2, "0")}
          <span className="text-text-muted">:</span>
          {String(m).padStart(2, "0")}
        </span>
        <span className="text-xs text-text-muted mt-1 uppercase tracking-wide">
          of {goalHours}h goal
        </span>
      </div>
    </div>
  );
}
