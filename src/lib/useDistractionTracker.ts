"use client";

import { useEffect, useRef } from "react";

/**
 * While `active` is true, tracks how long the tab has been hidden/unfocused
 * each minute and reports it to /api/distraction. The server accumulates
 * continuous away-time and fires a warning once it crosses 30 minutes.
 */
export function useDistractionTracker(
  active: boolean,
  onWarning: () => void
) {
  const hiddenMsRef = useRef(0);
  const lastChangeRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    lastChangeRef.current = Date.now();
    isHiddenRef.current =
      typeof document !== "undefined" ? document.hidden : false;
  }, []);

  useEffect(() => {
    if (!active) return;

    function mark() {
      const now = Date.now();
      if (isHiddenRef.current) {
        hiddenMsRef.current += now - lastChangeRef.current;
      }
      lastChangeRef.current = now;
    }

    function onVisibilityChange() {
      mark();
      isHiddenRef.current = document.hidden || !document.hasFocus();
    }

    function onBlur() {
      mark();
      isHiddenRef.current = true;
    }

    function onFocus() {
      mark();
      isHiddenRef.current = document.hidden ? true : false;
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);

    const interval = setInterval(async () => {
      mark();
      const awayMinutes = hiddenMsRef.current / 60000;
      const delta = awayMinutes >= 0.9 ? 1 : 0;
      hiddenMsRef.current = 0;

      try {
        const res = await fetch("/api/distraction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ awayMinutesDelta: delta }),
        });
        const data = await res.json();
        if (data?.warned) onWarning();
      } catch {
        // best-effort — a missed heartbeat just means one fewer data point
      }
    }, 60_000);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}
