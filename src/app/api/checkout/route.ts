import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { completeCheckout } from "@/lib/tracking";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const entries = body?.entries;
  if (!Array.isArray(entries) || entries.length === 0) {
    return NextResponse.json(
      { error: "Timesheet entries are required." },
      { status: 400 }
    );
  }

  try {
    const result = await completeCheckout(session.user.id, entries);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not check out." },
      { status: 400 }
    );
  }
}
