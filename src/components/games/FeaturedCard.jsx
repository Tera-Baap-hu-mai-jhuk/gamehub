import { Link } from "@tanstack/react-router";
import { Play, Sparkles } from "lucide-react";
import GameArt from "@/components/games/GameArt";

export default function FeaturedCard({ game, best }) {
  return (
    <Link
      to="/play/$gameId"
      params={{ gameId: game.id }}
      className="focusable group relative flex min-h-[220px] overflow-hidden rounded-md border border-white/[0.08] bg-white/[0.03] transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-white/25 sm:min-h-[260px]"
      aria-label={`Play featured game ${game.title}`}
    >
      <div className="relative z-10 flex w-[58%] flex-col justify-between p-5 sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-[rgba(255,209,102,0.15)] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
            <Sparkles className="h-3 w-3" /> Featured
          </span>
          <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{game.title}</h3>
          <p className="mt-2 max-w-[26ch] text-[13px] leading-relaxed text-muted-foreground sm:text-sm">{game.description}</p>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-[13px] font-bold text-primary-foreground transition-transform group-hover:translate-x-0.5">
            <Play className="h-4 w-4 fill-current" /> Play now
          </span>
          {best != null && (
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Best {best}
            </span>
          )}
        </div>
      </div>
      <div className="absolute inset-y-0 right-0 w-[55%]">
        <div
          className="absolute inset-0 opacity-40 blur-2xl"
          style={{ background: `radial-gradient(60% 60% at 70% 45%, ${game.accent}, transparent 70%)` }}
        />
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.05]">
          <GameArt game={game} />
        </div>
        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0C1119] to-transparent" />
      </div>
    </Link>
  );
}