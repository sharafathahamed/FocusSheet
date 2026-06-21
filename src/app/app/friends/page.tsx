"use client";

import { useEffect, useState, useCallback } from "react";
import AppShell from "@/components/AppShell";

type Profile = {
  id: string;
  name: string;
  email: string;
};

type ActiveSession = {
  id: string;
  checkInAt: string;
  distractionWarnings: number;
  awayStreakMinutes: number;
  distractionMinutes: number;
};

type TimesheetEntry = {
  id: string;
  category: string;
  hours: number;
  description: string | null;
};

type CompletedSession = {
  id: string;
  checkInAt: string;
  checkOutAt: string;
  distractionWarnings: number;
  distractionMinutes: number;
  entries: TimesheetEntry[];
};

type Friend = {
  friendshipId: string;
  user: Profile;
  activeSession: ActiveSession | null;
  lastCompletedSession: CompletedSession | null;
};

type FriendRequest = {
  friendshipId: string;
  user: Profile;
  createdAt: string;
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

export default function FriendsPage() {
  const [data, setData] = useState<{
    pendingReceived: FriendRequest[];
    pendingSent: FriendRequest[];
    friends: Friend[];
  }>({ pendingReceived: [], pendingSent: [], friends: [] });

  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
  const [expandedFriends, setExpandedFriends] = useState<Record<string, boolean>>({});

  const fetchFriends = useCallback(async () => {
    try {
      const res = await fetch("/api/friends");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Failed to fetch friends:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFriends();
    // Poll friends status list every 30 seconds for live updates
    const interval = setInterval(fetchFriends, 30_000);
    return () => clearInterval(interval);
  }, [fetchFriends]);

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviting(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      const res = await fetch("/api/friends/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        setInviteError(json.error || "Something went wrong.");
      } else {
        setInviteSuccess(`Invitation sent successfully to ${inviteEmail}!`);
        setInviteEmail("");
        fetchFriends();
      }
    } catch (err) {
      setInviteError("Connection error. Please try again.");
    } finally {
      setInviting(false);
    }
  }

  async function handleResponse(friendshipId: string, action: "accept" | "decline") {
    try {
      const res = await fetch("/api/friends/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendshipId, action }),
      });
      if (res.ok) {
        fetchFriends();
      }
    } catch (e) {
      console.error(`Failed to ${action} friendship:`, e);
    }
  }

  function toggleExpand(friendshipId: string) {
    setExpandedFriends((prev) => ({
      ...prev,
      [friendshipId]: !prev[friendshipId],
    }));
  }

  return (
    <AppShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-text">Co-Workers & Friends</h1>
          <p className="text-text-muted text-sm mt-1">
            Stay accountable together. Monitor your friend's live focus timers, away warning streaks, and logged timesheets.
          </p>
        </div>
      </div>

      {/* Main Grid: Left Column (Invite & Requests), Right Column (Friends List) */}
      <div className="grid lg:grid-cols-[320px_1fr] gap-10 items-start">
        
        {/* Left Panel */}
        <div className="space-y-6">
          
          {/* Invite Widget */}
          <div className="border border-line rounded-2xl p-5 bg-surface-2/10 relative overflow-hidden">
            <h3 className="font-display text-sm font-bold text-text mb-2">Invite a Friend</h3>
            <p className="text-text-muted text-[11px] leading-relaxed mb-4">
              Enter your friend's email address to connect and share your real-time check-in and timesheet logs.
            </p>

            <form onSubmit={handleInviteSubmit} className="space-y-3">
              <input
                type="email"
                required
                placeholder="friend@email.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full bg-surface-2 border border-line rounded-lg px-3 py-2 text-xs outline-none focus:border-amber text-text transition"
              />
              <button
                type="submit"
                disabled={inviting}
                className="w-full rounded-lg bg-amber text-ink font-bold py-2 text-xs hover:opacity-90 disabled:opacity-40 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {inviting ? (
                  <span>Inviting...</span>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Send Invite
                  </>
                )}
              </button>
            </form>

            {inviteSuccess && (
              <div className="mt-3 bg-sage-soft/10 border border-sage/30 text-sage text-[10px] rounded-lg p-2.5 font-medium">
                {inviteSuccess}
              </div>
            )}
            {inviteError && (
              <div className="mt-3 bg-rose-soft/10 border border-rose/30 text-rose text-[10px] rounded-lg p-2.5 font-medium">
                {inviteError}
              </div>
            )}
          </div>

          {/* Pending Invites List */}
          <div className="border border-line rounded-2xl p-5 bg-surface-2/10">
            <h3 className="font-display text-sm font-bold text-text mb-3">Pending Requests</h3>

            {loading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-10 bg-line rounded" />
                <div className="h-10 bg-line rounded" />
              </div>
            ) : data.pendingReceived.length === 0 && data.pendingSent.length === 0 ? (
              <p className="text-text-muted text-xs italic py-2">No pending requests.</p>
            ) : (
              <div className="space-y-4">
                
                {/* Received Invites */}
                {data.pendingReceived.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-amber">Received</span>
                    {data.pendingReceived.map((req) => (
                      <div key={req.friendshipId} className="border border-line rounded-lg p-2.5 bg-bg/50 flex flex-col gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate text-text">{req.user.name}</p>
                          <p className="text-[10px] text-text-muted truncate">{req.user.email}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleResponse(req.friendshipId, "accept")}
                            className="flex-1 bg-sage text-ink font-bold py-1 rounded text-[10px] hover:opacity-90 transition cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleResponse(req.friendshipId, "decline")}
                            className="flex-1 bg-surface-2 border border-line text-text-muted font-semibold py-1 rounded text-[10px] hover:bg-surface-2/80 transition cursor-pointer"
                          >
                            Ignore
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Sent Invites */}
                {data.pendingSent.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-text-muted">Sent (Awaiting response)</span>
                    {data.pendingSent.map((req) => (
                      <div key={req.friendshipId} className="border border-line rounded-lg p-2.5 bg-bg/40 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate text-text">{req.user.name || req.user.email}</p>
                          <p className="text-[9px] text-text-muted truncate">{req.user.email}</p>
                        </div>
                        <button
                          onClick={() => handleResponse(req.friendshipId, "decline")}
                          className="text-[9px] text-text-muted hover:text-rose transition py-1 px-2 rounded hover:bg-rose-soft/10 cursor-pointer shrink-0 border border-line"
                          title="Cancel Invite"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}
          </div>

        </div>

        {/* Right Panel: Friends Activity Stream */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-text flex items-center gap-2">
            Connected Activity Feed
            {!loading && (
              <span className="text-xs bg-surface border border-line px-2.5 py-0.5 rounded-full font-mono text-text-muted font-normal select-none">
                {data.friends.length} Connected
              </span>
            )}
          </h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="border border-line rounded-2xl p-6 h-36 bg-surface-2/10 animate-pulse" />
              ))}
            </div>
          ) : data.friends.length === 0 ? (
            <div className="border border-dashed border-line rounded-2xl p-12 text-center bg-surface-2/5">
              <div className="text-text-muted mx-auto w-12 h-12 flex items-center justify-center bg-surface-2/30 rounded-full border border-line mb-4">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-text mb-1">No friends added yet</h4>
              <p className="text-text-muted text-xs max-w-sm mx-auto leading-relaxed">
                Connect with co-workers or friends to see their focus check-ins, warning bars, and daily completed timesheets. Type their email on the left to start!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.friends.map((friend) => {
                const active = friend.activeSession;
                const completed = friend.lastCompletedSession;
                const isExpanded = !!expandedFriends[friend.friendshipId];

                // Calculate completed hours
                const completedHours = completed
                  ? completed.entries.reduce((sum, e) => sum + e.hours, 0)
                  : 0;

                return (
                  <div
                    key={friend.friendshipId}
                    className={`border rounded-2xl bg-surface-2/10 hover:bg-surface-2/15 transition-all duration-300 overflow-hidden ${
                      active ? "border-sage/40 ring-1 ring-sage/10 bg-sage-soft/2" : "border-line"
                    }`}
                  >
                    {/* Header Row */}
                    <div 
                      onClick={() => toggleExpand(friend.friendshipId)}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-3">
                        {/* Profile Avatar Icon */}
                        <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border ${
                          active ? "bg-sage-soft/20 border-sage text-sage" : "bg-surface border-line text-text-muted"
                        }`}>
                          <span className="font-display font-black text-sm uppercase">
                            {friend.user.name.slice(0, 2)}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-text">{friend.user.name}</h4>
                            
                            {/* Live Status Pill */}
                            {active ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-sage-soft/20 border border-sage/40 text-sage animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-sage" />
                                Checked In
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono bg-surface border border-line text-text-muted">
                                Offline
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-text-muted mt-0.5">{friend.user.email}</p>
                        </div>
                      </div>

                      {/* Right-aligned Status / Live Stopwatch */}
                      <div className="flex items-center gap-4">
                        {active ? (
                          <div className="text-right sm:text-right">
                            <span className="text-[10px] text-text-muted font-mono block uppercase">Active Focus Block</span>
                            <FriendActiveSessionTicker checkInAt={active.checkInAt} />
                          </div>
                        ) : completed ? (
                          <div className="text-right">
                            <span className="text-[10px] text-text-muted font-mono block uppercase">Last checkout</span>
                            <span className="text-xs font-semibold text-text">
                              {new Date(completed.checkOutAt).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-text-muted italic">No sessions logged</span>
                        )}

                        <div className={`text-text-muted transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Section: Status details & Last completed Timesheet */}
                    {isExpanded && (
                      <div className="px-5 pb-5 pt-2 border-t border-line/50 bg-surface/20 space-y-4">
                        
                        {/* Live Active Info */}
                        {active && (
                          <div className="bg-bg/40 border border-line/60 rounded-xl p-3 space-y-2">
                            <h5 className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
                              Live Session Metrics
                            </h5>
                            
                            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                              <div>
                                <span className="text-text-muted">Away Streak:</span>{" "}
                                <strong className="text-text">{active.awayStreakMinutes}m / 30m</strong>
                              </div>
                              <div>
                                <span className="text-text-muted">Total Warnings:</span>{" "}
                                <strong className={active.distractionWarnings > 0 ? "text-rose" : "text-sage"}>
                                  {active.distractionWarnings}
                                </strong>
                              </div>
                            </div>

                            {/* Away Streak Meter */}
                            <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-line mt-1">
                              <div 
                                className={`h-full rounded-full transition-all duration-1000 ${
                                  active.awayStreakMinutes >= 20 ? "bg-rose" : active.awayStreakMinutes >= 10 ? "bg-amber" : "bg-sage"
                                }`}
                                style={{ width: `${Math.min(100, (active.awayStreakMinutes / 30) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Last Completed Timesheet */}
                        <div>
                          <div className="flex justify-between items-baseline mb-2.5">
                            <h5 className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold">
                              Last Logged Timesheet
                            </h5>
                            {completed && (
                              <span className={`text-[10px] font-mono font-bold ${
                                completed.distractionWarnings === 0 ? "text-sage" : "text-text-muted"
                              }`}>
                                {completed.distractionWarnings === 0 ? "✨ 100% Distraction Free" : `⚠️ ${completed.distractionWarnings} Warnings`}
                              </span>
                            )}
                          </div>

                          {!completed ? (
                            <p className="text-xs text-text-muted italic py-1 bg-bg/20 rounded border border-dashed border-line p-3">No activity logs recorded yet.</p>
                          ) : (
                            <div className="border border-line/60 rounded-xl overflow-hidden bg-bg/40 divide-y divide-line">
                              {/* Grid Header */}
                              <div className="grid grid-cols-[110px_1fr_60px] bg-surface text-[9px] font-mono uppercase tracking-wider text-text-muted font-bold p-2 select-none">
                                <div>Category</div>
                                <div>Activity notes</div>
                                <div className="text-right">Hours</div>
                              </div>

                              {/* Grid Rows */}
                              {completed.entries.map((entry) => (
                                <div key={entry.id} className="grid grid-cols-[110px_1fr_60px] items-center text-xs p-2.5 font-medium hover:bg-surface-2/20 transition-colors">
                                  <div className="flex items-center gap-1.5">
                                    <span 
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: CATEGORY_COLORS[entry.category] }}
                                    />
                                    <span className="text-text">{CATEGORY_LABEL[entry.category]}</span>
                                  </div>
                                  <div className="text-text-muted truncate pr-2">
                                    {entry.description || <span className="italic text-line font-normal">No details</span>}
                                  </div>
                                  <div className="font-mono text-right text-text">{entry.hours.toFixed(2)}h</div>
                                </div>
                              ))}

                              {/* Total Row */}
                              <div className="grid grid-cols-[110px_1fr_60px] items-center text-xs p-2.5 font-bold bg-surface/30">
                                <div className="text-text-muted font-mono text-[10px]">Total Hours</div>
                                <div />
                                <div className="font-mono text-right text-amber">{completedHours.toFixed(2)}h</div>
                              </div>
                            </div>
                          )}
                        </div>

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </AppShell>
  );
}

// Subcomponent: Live Stopwatch Timer for Friends list
function FriendActiveSessionTicker({ checkInAt }: { checkInAt: string }) {
  const [elapsedSecs, setElapsedSecs] = useState(0);

  useEffect(() => {
    const start = new Date(checkInAt).getTime();
    const update = () => {
      setElapsedSecs(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [checkInAt]);

  const h = Math.floor(elapsedSecs / 3600);
  const m = Math.floor((elapsedSecs % 3600) / 60);
  const s = elapsedSecs % 60;
  const showBlink = s % 2 === 0;

  return (
    <span className="font-mono font-bold text-text tabular-nums text-sm">
      {String(h).padStart(2, "0")}
      <span className={showBlink ? "opacity-100" : "opacity-25"}>:</span>
      {String(m).padStart(2, "0")}
      <span className={showBlink ? "opacity-100" : "opacity-25"}>:</span>
      {String(s).padStart(2, "0")}
    </span>
  );
}
