import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getActiveSession, MIN_CHECKIN_HOURS, hoursBetween } from "@/lib/tracking";
import { withApiErrorHandling } from "@/lib/apiError";

export const GET = withApiErrorHandling(async () => {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const active = await getActiveSession(session.user.id);
  if (!active) return NextResponse.json({ active: null });

  const elapsedHours = hoursBetween(active.checkInAt, new Date());
  return NextResponse.json({
    active: {
      ...active,
      elapsedHours,
      canCheckOut: elapsedHours >= MIN_CHECKIN_HOURS,
      minCheckInHours: MIN_CHECKIN_HOURS,
    },
  });
});
