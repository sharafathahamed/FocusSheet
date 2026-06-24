"use client";

import { useEffect, useState, useRef } from "react";
import AppShell from "@/components/AppShell";

// Web Audio API Synthesizer for a premium, clean focus-complete chime
function playSuccessChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    const playTone = (time: number, freq: number, duration: number, volume: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + duration);
    };

    const now = ctx.currentTime;
    // Pleasant melodic sequence (Arpeggio in C Major)
    playTone(now, 523.25, 0.6, 0.15);       // C5
    playTone(now + 0.15, 659.25, 0.6, 0.15);  // E5
    playTone(now + 0.30, 783.99, 0.8, 0.15);  // G5
    playTone(now + 0.45, 1046.50, 1.2, 0.2);  // C6
  } catch (e) {
    console.error("Failed to play synthesized chime:", e);
  }
}

// SVG Circle properties
const SIZE = 280;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Preset = {
  label: string;
  hours: number;
  minutes: number;
  seconds: number;
};

const PRESETS: Preset[] = [
  { label: "25m Pomodoro", hours: 0, minutes: 25, seconds: 0 },
  { label: "50m Double Pomo", hours: 0, minutes: 50, seconds: 0 },
  { label: "1h Deep Work", hours: 1, minutes: 0, seconds: 0 },
  { label: "2h Super Focus", hours: 2, minutes: 0, seconds: 0 },
  { label: "5m Short Break", hours: 0, minutes: 5, seconds: 0 },
  { label: "15m Long Break", hours: 0, minutes: 15, seconds: 0 },
];

export default function TimerPage() {
  // Input fields
  const [reason, setReason] = useState("");
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);

  // Timer operational states
  const [isActive, setIsActive] = useState(false); // setup vs running
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [totalDuration, setTotalDuration] = useState(0); // in seconds
  const [completed, setCompleted] = useState(false);

  // Settings
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Ref for the fullscreen container
  const timerContainerRef = useRef<HTMLDivElement>(null);
  // Ref for Wake Lock
  const wakeLockRef = useRef<any>(null);

  // Load state from localStorage on mount
  useEffect(() => {
    const savedActive = localStorage.getItem("fs_timer_active") === "true";
    const savedReason = localStorage.getItem("fs_timer_reason") || "";
    const savedTotalDuration = parseInt(localStorage.getItem("fs_timer_total_duration") || "0", 10);
    const savedIsPaused = localStorage.getItem("fs_timer_paused") === "true";

    setReason(savedReason);

    if (savedActive && savedTotalDuration > 0) {
      if (savedIsPaused) {
        const savedTimeLeft = parseInt(localStorage.getItem("fs_timer_time_left") || "0", 10);
        setTimeLeft(savedTimeLeft);
        setTotalDuration(savedTotalDuration);
        setIsActive(true);
        setIsPaused(true);
      } else {
        const savedEndTime = parseInt(localStorage.getItem("fs_timer_end_time") || "0", 10);
        const remaining = Math.max(0, Math.ceil((savedEndTime - Date.now()) / 1000));
        if (remaining > 0) {
          setTimeLeft(remaining);
          setTotalDuration(savedTotalDuration);
          setIsActive(true);
          setIsPaused(false);
        } else {
          // Completed while user was away
          setCompleted(true);
          setIsActive(true);
          setTimeLeft(0);
          setTotalDuration(savedTotalDuration);
          localStorage.removeItem("fs_timer_active");
        }
      }
    }
  }, []);

  // Save/Sync timer status with localStorage
  useEffect(() => {
    if (isActive && !completed) {
      localStorage.setItem("fs_timer_active", "true");
      localStorage.setItem("fs_timer_reason", reason);
      localStorage.setItem("fs_timer_total_duration", String(totalDuration));
      localStorage.setItem("fs_timer_paused", String(isPaused));

      if (isPaused) {
        localStorage.setItem("fs_timer_time_left", String(timeLeft));
        localStorage.removeItem("fs_timer_end_time");
      } else {
        const endTime = Date.now() + timeLeft * 1000;
        localStorage.setItem("fs_timer_end_time", String(endTime));
        localStorage.removeItem("fs_timer_time_left");
      }
    } else {
      localStorage.removeItem("fs_timer_active");
      localStorage.removeItem("fs_timer_reason");
      localStorage.removeItem("fs_timer_total_duration");
      localStorage.removeItem("fs_timer_paused");
      localStorage.removeItem("fs_timer_end_time");
      localStorage.removeItem("fs_timer_time_left");
    }
  }, [isActive, isPaused, timeLeft, totalDuration, reason, completed]);

  // Screen Wake Lock implementation
  useEffect(() => {
    async function requestWakeLock() {
      if (typeof window === "undefined" || !("wakeLock" in navigator)) return;
      if (isActive && !isPaused && !completed) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
        } catch (err) {
          console.warn("Screen Wake Lock request failed:", err);
        }
      }
    }

    function releaseWakeLock() {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().then(() => {
          wakeLockRef.current = null;
        });
      }
    }

    if (isActive && !isPaused && !completed) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    return () => {
      releaseWakeLock();
    };
  }, [isActive, isPaused, completed]);

  // Main countdown ticking logic
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && !isPaused && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setCompleted(true);
            if (soundEnabled) {
              playSuccessChime();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, isPaused, timeLeft, soundEnabled]);

  // Browser Document Title Ticker Update
  useEffect(() => {
    if (isActive && !completed) {
      const formatted = formatTimeStr(timeLeft);
      const cleanReason = reason.trim() || "Focus session";
      document.title = `[${formatted}] ${cleanReason} - Focus Timer`;
    } else if (completed) {
      document.title = "🎉 Finished! - Focus Timer";
    } else {
      document.title = "Focus Timer - FocusSheet";
    }

    return () => {
      document.title = "Focus Timer - FocusSheet";
    };
  }, [isActive, timeLeft, reason, completed]);

  // Track Fullscreen Mode state changes via API events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Format Helper
  const formatTimeStr = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleStart = () => {
    const totalSecs = hours * 3600 + minutes * 60 + seconds;
    if (totalSecs <= 0) return;
    setTotalDuration(totalSecs);
    setTimeLeft(totalSecs);
    setCompleted(false);
    setIsPaused(false);
    setIsActive(true);
  };

  const handlePauseToggle = () => {
    setIsPaused((prev) => !prev);
  };

  const handleReset = () => {
    setTimeLeft(totalDuration);
    setCompleted(false);
    setIsPaused(false);
  };

  const handleExit = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsActive(false);
    setIsPaused(false);
    setCompleted(false);
    setTimeLeft(0);
  };

  const applyPreset = (preset: Preset) => {
    setHours(preset.hours);
    setMinutes(preset.minutes);
    setSeconds(preset.seconds);
  };

  const toggleFullscreen = () => {
    const element = timerContainerRef.current;
    if (!element) return;

    if (!document.fullscreenElement) {
      element.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error("Error attempting to enable fullscreen:", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  // Calculations for progress circle
  const progressRatio = totalDuration > 0 ? timeLeft / totalDuration : 0;
  const strokeOffset = CIRCUMFERENCE * (1 - progressRatio);

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto">
        {!isActive ? (
          /* ================= SETUP STATE ================= */
          <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div>
              <h1 className="font-display text-3xl font-bold text-text">Focus Timer</h1>
              <p className="text-text-muted text-sm mt-1">
                Configure a dedicated countdown timer to structure your work block.
              </p>
            </div>

            {/* Config Box */}
            <div className="border border-line rounded-2xl p-6 md:p-8 bg-surface-2/10 relative overflow-hidden">
              {/* Glow backdrop decorative */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber/5 rounded-full blur-[80px] -z-10 pointer-events-none" />
              
              <div className="space-y-6">
                {/* Reason Input */}
                <div className="space-y-2">
                  <label htmlFor="timer-reason" className="block text-xs font-mono font-bold text-text-muted uppercase tracking-wider">
                    What are you focusing on? <span className="text-amber">*</span>
                  </label>
                  <input
                    id="timer-reason"
                    type="text"
                    placeholder="e.g. Building analytics dashboard, Study session..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-sm outline-none focus:border-amber focus:ring-1 focus:ring-amber/30 text-text transition"
                    maxLength={100}
                  />
                </div>

                {/* Duration Spinners */}
                <div className="space-y-3">
                  <label className="block text-xs font-mono font-bold text-text-muted uppercase tracking-wider">
                    Duration
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    {/* Hours */}
                    <div className="bg-surface border border-line rounded-xl p-3 flex flex-col items-center">
                      <span className="text-[10px] font-mono text-text-muted uppercase">Hours</span>
                      <div className="flex items-center gap-3 mt-1.5">
                        <button
                          type="button"
                          onClick={() => setHours(prev => Math.max(0, prev - 1))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          -
                        </button>
                        <span className="font-mono text-lg font-bold text-text min-w-8 text-center">{hours}</span>
                        <button
                          type="button"
                          onClick={() => setHours(prev => Math.min(23, prev + 1))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Minutes */}
                    <div className="bg-surface border border-line rounded-xl p-3 flex flex-col items-center">
                      <span className="text-[10px] font-mono text-text-muted uppercase">Minutes</span>
                      <div className="flex items-center gap-3 mt-1.5">
                        <button
                          type="button"
                          onClick={() => setMinutes(prev => Math.max(0, prev - 5))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          -
                        </button>
                        <span className="font-mono text-lg font-bold text-text min-w-8 text-center">{minutes}</span>
                        <button
                          type="button"
                          onClick={() => setMinutes(prev => Math.min(59, prev + 5))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Seconds */}
                    <div className="bg-surface border border-line rounded-xl p-3 flex flex-col items-center">
                      <span className="text-[10px] font-mono text-text-muted uppercase">Seconds</span>
                      <div className="flex items-center gap-3 mt-1.5">
                        <button
                          type="button"
                          onClick={() => setSeconds(prev => Math.max(0, prev - 10))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          -
                        </button>
                        <span className="font-mono text-lg font-bold text-text min-w-8 text-center">{seconds}</span>
                        <button
                          type="button"
                          onClick={() => setSeconds(prev => Math.min(59, prev + 10))}
                          className="w-6 h-6 rounded bg-surface-2 border border-line text-text-muted hover:text-text hover:bg-surface-2/80 transition flex items-center justify-center font-bold text-sm cursor-pointer select-none"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="space-y-2">
                  <span className="block text-xs font-mono text-text-muted uppercase tracking-wider font-semibold">
                    Quick Presets
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="py-2.5 px-3 rounded-xl border border-line bg-surface/40 text-xs font-semibold text-text hover:bg-surface/90 hover:border-text-muted transition cursor-pointer text-left flex justify-between items-center"
                      >
                        <span>{p.label}</span>
                        <span className="text-[10px] text-text-muted font-mono font-normal">
                          {p.hours > 0 ? `${p.hours}h` : ""}{p.minutes}m
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sound settings toggler */}
                <div className="flex items-center justify-between border-t border-line/40 pt-4 mt-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-text">Completion Alert Sound</span>
                    <span className="text-[10px] text-text-muted">Play a pleasant chiming sound when the timer runs out.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${
                      soundEnabled ? "bg-amber" : "bg-surface-2 border-line"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-bg shadow ring-0 transition duration-200 ease-in-out ${
                        soundEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Start Button */}
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!reason.trim() || (hours === 0 && minutes === 0 && seconds === 0)}
                  className="w-full mt-2 rounded-xl bg-amber text-ink font-bold py-3.5 hover:bg-amber/95 hover:shadow-[0_0_20px_rgba(232,162,61,0.25)] transition duration-200 disabled:opacity-30 disabled:cursor-not-allowed text-sm shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Start Focus Session
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ================= RUNNING ACTIVE TIMER ================= */
          <div 
            ref={timerContainerRef}
            className={`flex flex-col items-center justify-center min-h-[500px] transition-colors duration-500 rounded-2xl relative overflow-hidden px-6 py-10 ${
              isFullscreen 
                ? "fixed inset-0 z-50 bg-bg border-none" 
                : "border border-line bg-surface-2/5"
            }`}
          >
            {/* Glowing ambient backgrounds */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] rounded-full blur-[140px] -z-10 pointer-events-none transition-all duration-[2000ms] ${
              completed
                ? "bg-sage/15"
                : isPaused
                ? "bg-text-muted/5 animate-none"
                : "bg-amber/10 animate-pulse-slow"
            }`} />

            {/* Back Button (Floating in top-left during Fullscreen) */}
            <div className={`absolute top-6 left-6 flex items-center gap-2 z-10`}>
              <button
                onClick={handleExit}
                className="px-3.5 py-1.5 rounded-lg border border-line bg-surface/65 backdrop-blur-md text-xs font-semibold text-text-muted hover:text-text hover:bg-surface transition cursor-pointer flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Exit Timer
              </button>
            </div>

            {/* Fullscreen Button (Floating in top-right) */}
            <div className="absolute top-6 right-6 flex items-center gap-2 z-10">
              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-lg border border-line bg-surface/65 backdrop-blur-md text-text-muted hover:text-text hover:bg-surface transition cursor-pointer"
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Focus"}
              >
                {isFullscreen ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0l5 0M4 4l0 5m11 0l5-5m0 0l-5 0m5 0l0 5m-16 6l5 5m0 0l-5 0m5 0l0-5m11 0l5 5m0 0l0-5m0 5l-5 0" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                  </svg>
                )}
              </button>
            </div>

            {/* Timer Visual Section */}
            <div className="flex flex-col items-center justify-center my-auto">
              
              <div className="relative" style={{ width: SIZE, height: SIZE }}>
                {/* SVG Progress Circle */}
                <svg width={SIZE} height={SIZE} className="-rotate-90">
                  <defs>
                    <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--amber)" />
                      <stop offset="100%" stopColor="var(--sage)" />
                    </linearGradient>
                    <linearGradient id="completed-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--sage)" />
                      <stop offset="100%" stopColor="#87c777" />
                    </linearGradient>
                  </defs>
                  
                  {/* Outer glow overlay ring */}
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke={completed ? "var(--sage)" : "var(--amber)"}
                    strokeWidth={STROKE}
                    className="opacity-5 blur-[1px]"
                  />
                  
                  {/* Track ring */}
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth={STROKE}
                    className="opacity-40"
                  />

                  {/* Active Progress Ring */}
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke={completed ? "url(#completed-gradient)" : "url(#timer-gradient)"}
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={completed ? 0 : strokeOffset}
                    style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
                  />
                </svg>

                {/* Center text overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none">
                  {completed ? (
                    <div className="space-y-1 animate-bounce">
                      <span className="text-4xl">🎉</span>
                      <h3 className="font-display text-lg font-bold text-sage">Complete!</h3>
                    </div>
                  ) : (
                    <div className="space-y-1.5 w-full flex flex-col items-center">
                      <span className="text-[10px] font-mono text-text-muted uppercase tracking-wider font-semibold">
                        Focusing On
                      </span>
                      
                      {/* Truncated scrollable / line-clamped reason */}
                      <p className="text-sm font-semibold text-text max-w-[200px] font-display break-words line-clamp-3 leading-snug">
                        {reason || "Focus Session"}
                      </p>

                      <div className="w-6 h-[1px] bg-line/60 my-1" />

                      {/* Main Countdown string */}
                      <span className="font-mono text-3xl font-extrabold text-text tabular-nums tracking-tight">
                        {formatTimeStr(timeLeft)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action controls under dial */}
            <div className="mt-8 flex flex-col items-center gap-4 w-full max-w-xs">
              {completed ? (
                <div className="space-y-3 w-full animate-fade-in">
                  <div className="text-center bg-sage-soft/10 border border-sage/30 rounded-xl p-3.5">
                    <p className="text-xs text-text-muted leading-relaxed">
                      Amazing job! You focused on <strong className="text-text">{reason}</strong> for <strong className="text-text">{formatTimeStr(totalDuration)}</strong>.
                    </p>
                    <p className="text-[10px] text-text-muted/80 mt-1.5">
                      Don&apos;t forget to log this effort in your timesheet.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExit}
                    className="w-full rounded-xl bg-sage text-bg font-bold py-3 hover:opacity-95 shadow-lg transition cursor-pointer text-sm"
                  >
                    Done & Return
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 w-full justify-center">
                  {/* Pause / Resume Button */}
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className={`flex-1 rounded-xl font-bold py-3 text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      isPaused
                        ? "bg-amber text-ink hover:bg-amber/95"
                        : "bg-surface-2 border border-line text-text hover:bg-surface-2/80"
                    }`}
                  >
                    {isPaused ? (
                      <>
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Resume
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                        Pause
                      </>
                    )}
                  </button>

                  {/* Reset Button */}
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-3 rounded-xl bg-surface-2 border border-line text-text hover:bg-surface-2/80 transition cursor-pointer"
                    title="Reset Timer"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H12" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
