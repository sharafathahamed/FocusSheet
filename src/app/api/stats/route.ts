import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStatsInRange } from "@/lib/tracking";
import { withApiErrorHandling } from "@/lib/apiError";

function rangeFor(period: string): { from: Date; to: Date } {
  const to = new Date();
  const from = new Date();
  if (period === "day") {
    from.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    from.setDate(from.getDate() - 7);
  } else {
    from.setMonth(from.getMonth() - 1);
  }
  return { from, to };
}

export const GET = withApiErrorHandling(async (req: Request) => {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") ?? "week";
  const { from, to } = rangeFor(period);

  const stats = await getStatsInRange(session.user.id, from, to);
  return NextResponse.json({ period, from, to, ...stats });
});
