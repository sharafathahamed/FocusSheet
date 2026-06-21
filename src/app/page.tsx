import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await auth();
  if (session?.user) redirect("/app/dashboard");

  return (
    <main 
      className="min-h-screen flex flex-col items-center justify-center px-6 relative overflow-hidden bg-bg"
      style={{
        backgroundImage: 'radial-gradient(circle at center, rgba(43, 50, 61, 0.15) 1px, transparent 1px)',
        backgroundSize: '24px 24px'
      }}
    >
      {/* Background Glow Blobs */}
      <div className="absolute top-1/4 left-1/2 w-[500px] h-[500px] bg-amber/10 rounded-full blur-[120px] -z-10 pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-1/4 left-1/3 w-[300px] h-[300px] bg-explored/5 rounded-full blur-[100px] -z-10 pointer-events-none" />

      <div className="max-w-2xl text-center z-10 animate-fade-in">
        {/* Banner Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/50 backdrop-blur-sm px-4 py-1.5 text-[11px] font-semibold text-text-muted font-mono mb-8 tracking-wider shadow-sm select-none">
          <span className="w-2 h-2 rounded-full bg-amber animate-ping shrink-0" />
          <span className="text-text/90">PUNCH IN. STAY HONEST.</span>
        </div>

        {/* Heading */}
        <h1 className="font-display text-5xl sm:text-6xl md:text-7xl leading-[1.05] tracking-tight mb-8 text-text select-none">
          A logbook for the
          <br />
          hours that <span className="text-amber bg-clip-text">actually</span> count.
        </h1>

        {/* Description */}
        <p className="text-text-muted text-base sm:text-lg md:text-xl mb-12 max-w-xl mx-auto leading-relaxed">
          Check in, work your seven, log what you explored, learned, built, and rested — 
          and stay accountable the moment distractions try to steal your day.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-amber text-ink font-bold hover:bg-amber/95 hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(232,162,61,0.3)] transition-all duration-200 text-sm tracking-wide text-center cursor-pointer shadow-lg"
          >
            Log In
          </Link>
          <Link
            href="/register"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl border border-line bg-surface/30 backdrop-blur-sm text-text font-bold hover:bg-surface/70 hover:border-text-muted hover:scale-[1.02] transition-all duration-200 text-sm tracking-wide text-center cursor-pointer"
          >
            Create Account
          </Link>
        </div>
      </div>
    </main>
  );
}
