import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { friendships } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { friendshipId, action } = await req.json();
    if (!friendshipId || !action || (action !== "accept" && action !== "decline")) {
      return NextResponse.json(
        { error: "Friendship ID and a valid action ('accept' or 'decline') are required." },
        { status: 400 }
      );
    }

    // 1. Fetch the friendship request
    const [friendship] = await db
      .select()
      .from(friendships)
      .where(eq(friendships.id, friendshipId))
      .limit(1);

    if (!friendship) {
      return NextResponse.json({ error: "Friend request not found." }, { status: 404 });
    }

    // 2. Perform validation based on action
    if (action === "accept") {
      // Only the receiver can accept the invitation
      if (friendship.receiverId !== session.user.id) {
        return NextResponse.json(
          { error: "You cannot accept a request that was not sent to you." },
          { status: 403 }
        );
      }

      if (friendship.status === "ACCEPTED") {
        return NextResponse.json(
          { error: "Friend request has already been accepted." },
          { status: 400 }
        );
      }

      // Update status to ACCEPTED
      await db
        .update(friendships)
        .set({ status: "ACCEPTED" })
        .where(eq(friendships.id, friendshipId));
    } else {
      // Either requestor or receiver can cancel/decline/remove the friendship
      if (
        friendship.receiverId !== session.user.id &&
        friendship.requestorId !== session.user.id
      ) {
        return NextResponse.json(
          { error: "You are not authorized to cancel this friendship." },
          { status: 403 }
        );
      }

      // Delete the friendship row
      await db.delete(friendships).where(eq(friendships.id, friendshipId));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to respond to friend request." },
      { status: 500 }
    );
  }
}
