import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, RotateCcw, Trophy, Volume2, VolumeX, WifiOff } from "lucide-react";
import { getBest, getPrefs, recordScore, setPrefs } from "@/lib/storage";
import { CATEGORY_LABELS } from "@/lib/games/registry";
import { cn } from "@/lib/utils";

const ReportCtx = createContext(() => {});
export const useReport = () => useContext(ReportCtx);

export default function GameShell({ game, help = [], children }) {
  const [resetKey, setResetKey] = useState(0);
  const [best, setBest] = useState(null);
  const [sound, setSound] = useState(true);

  useEffect(() => {
    setBest(getBest(game.id));
    setSound(getPrefs().sound);
  }, [game.id, resetKey]);

  const report = useCallback(
    (value) => {
      // Win-count games accumulate; score games keep their personal best.
      const previous = getBest(game.id);
      const next = game.scoreLabel === "Wins" ? (previous ?? 0) + 1 : value;
      const stored = recordScore(game.id, next, game.scoreMode);
      setBest(stored);
    },
    [game.id, game.scoreMode, game.scoreLabel]
  );

  const toggleSound = () => {
    const next = setPrefs({ sound: !sound });
    setSound(next.sound);
  };

  return (
    <ReportCtx.Provider value={report}>
      <div className="min-h-screen">
        <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0A0E16]/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
            <Link
              to="/"
              className="focusable inline-flex items-center gap-1.5 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Library
            </Link>
            <div className="h-6 w-px bg-white/10" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-semibold tracking-tight sm:text-lg">{game.title}</h1>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                {CATEGORY_LABELS[game.category]} · {game.mode}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={sound ? "Mute sound" : "Unmute sound"}
                aria-pressed={!sound}
                className="focusable grid h-9 w-9 place-items-center rounded-sm border border-white/[0.08] bg-white/[0.03] text-muted-foreground transition-colors hover:text-foreground"
              >
                {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setResetKey((k) => k + 1)}
                className="focusable inline-flex h-9 items-center gap-1.5 rounded-sm bg-primary px-3 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto grid max-w-[1180px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_286px] lg:gap-6 lg:py-7">
          <div className="min-w-0">
            <details className="mb-4 rounded-md border border-white/[0.08] bg-white/[0.025] p-3 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" /> How to play
              </summary>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-muted-foreground">
                {help.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
            <div key={resetKey} className="min-w-0">
              {children}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-md border border-white/[0.08] bg-white/[0.025] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    {game.scoreLabel}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums tracking-tight">
                    {best == null ? "—" : best}
                  </p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-sm bg-[rgba(255,209,102,0.12)] text-primary">
                  <Trophy className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-muted-foreground">
                Saved in this browser only. Restarting the game keeps your best.
              </p>
            </div>

            <div className="hidden rounded-md border border-white/[0.08] bg-white/[0.025] p-4 lg:block">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" /> How to play
              </p>
              <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-muted-foreground">
                {help.map((line) => (
                  <li key={line} className="border-l border-white/10 pl-2.5">
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className={cn("rounded-md border border-white/[0.08] bg-white/[0.02] p-4")}>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                <WifiOff className="h-3.5 w-3.5" /> Local only
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                {game.controls} No account, network or download is used while you play.
              </p>
            </div>
          </aside>
        </main>
      </div>
    </ReportCtx.Provider>
  );
}