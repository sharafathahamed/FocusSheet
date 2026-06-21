import { db } from "@/db";
import { sessions, timesheetEntries, milestones } from "@/db/schema";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import { newId } from "@/lib/id";

export const MIN_CHECKIN_HOURS = 7;
export const REQUIRED_TIMESHEET_HOURS = 7;
export const DISTRACTION_THRESHOLD_MINUTES = 30;

export type Category = "EXPLORED" | "LEARNED" | "DEVELOPED" | "ON_REST";
export const CATEGORIES: Category[] = [
  "EXPLORED",
  "LEARNED",
  "DEVELOPED",
  "ON_REST",
];

export function hoursBetween(a: Date, b: Date) {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60);
}

export async function getActiveSession(userId: string) {
  const [session] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.isActive, true)))
    .limit(1);
  return session ?? null;
}

export async function startCheckIn(userId: string) {
  const existing = await getActiveSession(userId);
  if (existing) {
    throw new Error("Already checked in.");
  }
  const id = newId("session");
  await db.insert(sessions).values({
    id,
    userId,
    checkInAt: new Date(),
    isActive: true,
    isCompleted: false,
    lastHeartbeatAt: new Date(),
  });
  return id;
}

/** Records continuous away-from-tab time and decides whether a distraction warning fires. */
export async function recordHeartbeat(
  userId: string,
  awayMinutesDelta: number
) {
  const session = await getActiveSession(userId);
  if (!session) throw new Error("No active session.");

  let awayStreak = session.awayStreakMinutes + awayMinutesDelta;
  let warningsToAdd = 0;
  let distractionMinutesToAdd = 0;

  if (awayMinutesDelta <= 0) {
    // user came back to the tab — reset the continuous streak
    awayStreak = 0;
  } else if (awayStreak >= DISTRACTION_THRESHOLD_MINUTES) {
    warningsToAdd = 1;
    distractionMinutesToAdd = awayStreak;
    awayStreak = 0; // reset after warning so the next 30-minute block can re-trigger
  }

  await db
    .update(sessions)
    .set({
      awayStreakMinutes: awayStreak,
      distractionWarnings: session.distractionWarnings + warningsToAdd,
      distractionMinutes: session.distractionMinutes + distractionMinutesToAdd,
      lastHeartbeatAt: new Date(),
    })
    .where(eq(sessions.id, session.id));

  return { warned: warningsToAdd > 0 };
}

export async function completeCheckout(
  userId: string,
  entries: { category: Category; hours: number; description?: string }[]
) {
  const session = await getActiveSession(userId);
  if (!session) throw new Error("No active session.");

  const elapsedHours = hoursBetween(session.checkInAt, new Date());
  if (elapsedHours < MIN_CHECKIN_HOURS) {
    throw new Error(
      `Minimum check-in time is ${MIN_CHECKIN_HOURS} hours. You've completed ${elapsedHours.toFixed(
        2
      )}h so far.`
    );
  }

  const totalLogged = entries.reduce((sum, e) => sum + e.hours, 0);
  if (Math.abs(totalLogged - REQUIRED_TIMESHEET_HOURS) > 0.01) {
    throw new Error(
      `Timesheet hours must total exactly ${REQUIRED_TIMESHEET_HOURS}. You logged ${totalLogged}.`
    );
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    for (const e of entries) {
      await tx.insert(timesheetEntries).values({
        id: newId("entry"),
        sessionId: session.id,
        userId,
        category: e.category,
        hours: e.hours,
        description: e.description ?? null,
        date: now,
      });
    }
    await tx
      .update(sessions)
      .set({
        checkOutAt: now,
        isActive: false,
        isCompleted: true,
      })
      .where(eq(sessions.id, session.id));
  });

  const newlyAwarded = await evaluateMilestones(userId);
  return { sessionId: session.id, newlyAwarded };
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

async function hasMilestone(userId: string, type: string) {
  const [m] = await db
    .select({ id: milestones.id })
    .from(milestones)
    .where(and(eq(milestones.userId, userId), eq(milestones.type, type)))
    .limit(1);
  return !!m;
}

async function award(
  userId: string,
  type: string,
  title: string,
  description: string,
  category?: Category
) {
  if (await hasMilestone(userId, type)) return null;
  await db.insert(milestones).values({
    id: newId("milestone"),
    userId,
    type,
    title,
    description,
    category: category ?? null,
  });
  return { type, title, description, category };
}

/** Runs after every completed checkout — awards any newly-earned milestones. */
export async function evaluateMilestones(userId: string) {
  const completed = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.isCompleted, true)))
    .orderBy(desc(sessions.checkInAt));

  const awarded: NonNullable<Awaited<ReturnType<typeof award>>>[] = [];

  // First day complete
  if (completed.length >= 1) {
    const r = await award(
      userId,
      "FIRST_DAY",
      "First Day Logged",
      "Completed your very first full check-in day."
    );
    if (r) awarded.push(r);
  }

  // Streak calculation (consecutive calendar days with a completed session)
  const dayKeys = Array.from(
    new Set(
      completed.map((s) => startOfDay(s.checkOutAt ?? s.checkInAt).getTime())
    )
  ).sort((a, b) => b - a);

  let streak = 0;
  let cursor = startOfDay(new Date()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  // allow the streak to start either today or yesterday (in case checkout was just made)
  if (dayKeys[0] === cursor || dayKeys[0] === cursor - oneDay) {
    cursor = dayKeys[0];
    streak = 1;
    for (let i = 1; i < dayKeys.length; i++) {
      if (dayKeys[i] === cursor - oneDay) {
        streak++;
        cursor -= oneDay;
      } else {
        break;
      }
    }
  }

  if (streak >= 7) {
    const r = await award(
      userId,
      "ONE_WEEK_STREAK",
      "One Week Strong",
      "Completed a full session 7 days in a row."
    );
    if (r) awarded.push(r);
  }
  if (streak >= 30) {
    const r = await award(
      userId,
      "ONE_MONTH_STREAK",
      "One Month Strong",
      "Completed a full session 30 days in a row."
    );
    if (r) awarded.push(r);
  }

  // Distraction-free day / week
  const latest = completed[0];
  if (latest && latest.distractionWarnings === 0) {
    const r = await award(
      userId,
      "DISTRACTION_FREE_DAY",
      "Laser Focused",
      "Completed a full day with zero distraction warnings."
    );
    if (r) awarded.push(r);
  }
  const last7 = completed.slice(0, 7);
  if (last7.length === 7 && last7.every((s) => s.distractionWarnings === 0)) {
    const r = await award(
      userId,
      "DISTRACTION_FREE_WEEK",
      "Iron Focus",
      "Seven completed days in a row with zero distraction warnings."
    );
    if (r) awarded.push(r);
  }

  // Category totals (cumulative hours)
  const entries = await db
    .select()
    .from(timesheetEntries)
    .where(eq(timesheetEntries.userId, userId));

  const totals: Record<Category, number> = {
    EXPLORED: 0,
    LEARNED: 0,
    DEVELOPED: 0,
    ON_REST: 0,
  };
  for (const e of entries) totals[e.category as Category] += e.hours;

  const thresholds = [50, 100, 200];
  for (const cat of ["EXPLORED", "LEARNED", "DEVELOPED"] as Category[]) {
    for (const t of thresholds) {
      if (totals[cat] >= t) {
        const r = await award(
          userId,
          `CATEGORY_${cat}_${t}`,
          `${t}h ${cat.charAt(0) + cat.slice(1).toLowerCase()}`,
          `Logged ${t}+ cumulative hours under ${cat.toLowerCase()}.`,
          cat
        );
        if (r) awarded.push(r);
      }
    }
  }

  return awarded;
}

export async function getSessionHistory(userId: string, limit = 60) {
  return db.query.sessions.findMany({
    where: eq(sessions.userId, userId),
    orderBy: [desc(sessions.checkInAt)],
    limit: limit,
    with: {
      entries: true,
    },
  });
}

export async function getEntriesForSession(sessionId: string) {
  return db
    .select()
    .from(timesheetEntries)
    .where(eq(timesheetEntries.sessionId, sessionId));
}

export async function getStatsInRange(userId: string, from: Date, to: Date) {
  const sessionsInRange = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userId),
        eq(sessions.isCompleted, true),
        gte(sessions.checkInAt, from),
        lte(sessions.checkInAt, to)
      )
    );

  const sessionIds = sessionsInRange.map((s) => s.id);
  let entries: (typeof timesheetEntries.$inferSelect)[] = [];
  if (sessionIds.length > 0) {
    entries = await db
      .select()
      .from(timesheetEntries)
      .where(
        and(
          eq(timesheetEntries.userId, userId),
          gte(timesheetEntries.date, from),
          lte(timesheetEntries.date, to)
        )
      );
  }

  const categoryTotals: Record<Category, number> = {
    EXPLORED: 0,
    LEARNED: 0,
    DEVELOPED: 0,
    ON_REST: 0,
  };
  for (const e of entries) categoryTotals[e.category as Category] += e.hours;

  const totalDistractionMinutes = sessionsInRange.reduce(
    (s, ses) => s + ses.distractionMinutes,
    0
  );
  const totalDistractionWarnings = sessionsInRange.reduce(
    (s, ses) => s + ses.distractionWarnings,
    0
  );
  const daysLogged = sessionsInRange.length;
  const avgDistractionMinutesPerDay =
    daysLogged > 0 ? totalDistractionMinutes / daysLogged : 0;

  return {
    sessions: sessionsInRange,
    categoryTotals,
    totalDistractionMinutes,
    totalDistractionWarnings,
    daysLogged,
    avgDistractionMinutesPerDay,
  };
}
