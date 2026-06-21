import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users, friendships } from "@/db/schema";
import { eq, or, and } from "drizzle-orm";
import { newId } from "@/lib/id";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const targetEmail = email.toLowerCase().trim();

    // 1. Find user by email
    const [targetUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, targetEmail))
      .limit(1);

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // 2. Prevent inviting oneself
    if (targetUser.id === session.user.id) {
      return NextResponse.json(
        { error: "You cannot invite yourself." },
        { status: 400 }
      );
    }

    // 3. Check if friendship or request already exists
    // (either requestor = A and receiver = B, OR requestor = B and receiver = A)
    const [existingFriendship] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(
            eq(friendships.requestorId, session.user.id),
            eq(friendships.receiverId, targetUser.id)
          ),
          and(
            eq(friendships.requestorId, targetUser.id),
            eq(friendships.receiverId, session.user.id)
          )
        )
      )
      .limit(1);

    if (existingFriendship) {
      if (existingFriendship.status === "ACCEPTED") {
        return NextResponse.json(
          { error: "You are already friends with this user." },
          { status: 400 }
        );
      } else {
        return NextResponse.json(
          { error: "A friend request is already pending between you." },
          { status: 400 }
        );
      }
    }

    // 4. Create pending friendship request
    const id = newId("friendship");
    await db.insert(friendships).values({
      id,
      requestorId: session.user.id,
      receiverId: targetUser.id,
      status: "PENDING",
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, friendshipId: id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to invite friend." },
      { status: 500 }
    );
  }
}
