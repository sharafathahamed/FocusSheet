import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { friendships, users, sessions, timesheetEntries } from "@/db/schema";
import { eq, or, and, inArray, desc } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const currentUserId = session.user.id;

    // 1. Fetch all friendships involving the current user
    const list = await db
      .select()
      .from(friendships)
      .where(
        or(
          eq(friendships.requestorId, currentUserId),
          eq(friendships.receiverId, currentUserId)
        )
      );

    const pendingReceived = list.filter(
      (f) => f.receiverId === currentUserId && f.status === "PENDING"
    );
    const pendingSent = list.filter(
      (f) => f.requestorId === currentUserId && f.status === "PENDING"
    );
    const accepted = list.filter((f) => f.status === "ACCEPTED");

    // Collect all unique user IDs to resolve profile info (name, email)
    const receiverIds = pendingSent.map((f) => f.receiverId);
    const requestorIds = pendingReceived.map((f) => f.requestorId);
    const friendIds = accepted.map((f) =>
      f.requestorId === currentUserId ? f.receiverId : f.requestorId
    );

    const uniqueUserIds = Array.from(
      new Set([...receiverIds, ...requestorIds, ...friendIds])
    );

    // Resolve user profiles
    const profilesMap: Record<string, { id: string; name: string; email: string }> = {};
    if (uniqueUserIds.length > 0) {
      const userProfiles = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
        })
        .from(users)
        .where(inArray(users.id, uniqueUserIds));

      for (const p of userProfiles) {
        profilesMap[p.id] = p;
      }
    }

    // Resolve details for pending list
    const pendingReceivedRes = pendingReceived.map((f) => ({
      friendshipId: f.id,
      user: profilesMap[f.requestorId] || { id: f.requestorId, name: "Unknown User", email: "" },
      createdAt: f.createdAt,
    }));

    const pendingSentRes = pendingSent.map((f) => ({
      friendshipId: f.id,
      user: profilesMap[f.receiverId] || { id: f.receiverId, name: "Unknown User", email: "" },
      createdAt: f.createdAt,
    }));

    // For each accepted friend, resolve active session and last completed session
    const friendsRes = [];
    for (const f of accepted) {
      const friendId = f.requestorId === currentUserId ? f.receiverId : f.requestorId;
      const friendProfile = profilesMap[friendId] || {
        id: friendId,
        name: "Unknown User",
        email: "",
      };

      // Query active session
      const [activeSession] = await db
        .select()
        .from(sessions)
        .where(and(eq(sessions.userId, friendId), eq(sessions.isActive, true)))
        .limit(1);

      // Query last completed session
      const [lastCompletedSession] = await db
        .select()
        .from(sessions)
        .where(and(eq(sessions.userId, friendId), eq(sessions.isCompleted, true)))
        .orderBy(desc(sessions.checkOutAt))
        .limit(1);

      let lastCompletedWithEntries = null;
      if (lastCompletedSession) {
        const entries = await db
          .select({
            id: timesheetEntries.id,
            category: timesheetEntries.category,
            hours: timesheetEntries.hours,
            description: timesheetEntries.description,
          })
          .from(timesheetEntries)
          .where(eq(timesheetEntries.sessionId, lastCompletedSession.id));

        lastCompletedWithEntries = {
          ...lastCompletedSession,
          entries,
        };
      }

      friendsRes.push({
        friendshipId: f.id,
        user: friendProfile,
        activeSession: activeSession ? {
          id: activeSession.id,
          checkInAt: activeSession.checkInAt,
          distractionWarnings: activeSession.distractionWarnings,
          awayStreakMinutes: activeSession.awayStreakMinutes,
          distractionMinutes: activeSession.distractionMinutes,
        } : null,
        lastCompletedSession: lastCompletedWithEntries,
      });
    }

    return NextResponse.json({
      pendingReceived: pendingReceivedRes,
      pendingSent: pendingSentRes,
      friends: friendsRes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load friends list." },
      { status: 500 }
    );
  }
}
