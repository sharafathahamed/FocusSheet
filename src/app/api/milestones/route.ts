import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { withApiErrorHandling } from "@/lib/apiError";

export const GET = withApiErrorHandling(async () => {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const list = await db
    .select()
    .from(milestones)
    .where(eq(milestones.userId, session.user.id))
    .orderBy(desc(milestones.achievedAt));

  return NextResponse.json({ milestones: list });
});
