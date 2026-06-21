import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { startCheckIn } from "@/lib/tracking";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  try {
    const id = await startCheckIn(session.user.id);
    return NextResponse.json({ ok: true, sessionId: id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not check in." },
      { status: 400 }
    );
  }
}
