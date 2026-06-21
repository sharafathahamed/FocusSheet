import { NextResponse } from "next/server";

/**
 * Wraps an API route handler so that ANY thrown error (database failure,
 * bad env config, unexpected bug) is turned into a clean JSON error
 * response instead of crashing into Next.js's default HTML error page —
 * which breaks frontend code that always expects `res.json()` to work.
 */
export function withApiErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<NextResponse>
) {
  return async (...args: Args): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (err) {
      console.error("API route error:", err);
      const message =
        err instanceof Error ? err.message : "Unexpected server error.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
