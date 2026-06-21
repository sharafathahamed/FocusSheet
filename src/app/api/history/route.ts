import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSessionHistory } from "@/lib/tracking";
import { withApiErrorHandling } from "@/lib/apiError";

export const GET = withApiErrorHandling(async () => {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const history = await getSessionHistory(session.user.id);
  return NextResponse.json({ sessions: history });
});
