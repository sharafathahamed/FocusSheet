import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { recordHeartbeat } from "@/lib/tracking";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const awayMinutesDelta = Number(body?.awayMinutesDelta ?? 0);

  try {
    const result = await recordHeartbeat(session.user.id, awayMinutesDelta);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Heartbeat failed." },
      { status: 400 }
    );
  }
}
