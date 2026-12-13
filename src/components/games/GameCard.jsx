import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Users } from "lucide-react";
import GameArt from "@/components/games/GameArt";
import { CATEGORY_LABELS } from "@/lib/games/registry";

export default function GameCard({ game, index = 0 }) {
  return (
    <Link
      to="/play/$gameId"
      params={{ gameId: game.id }}
      className="gh-rise focusable group relative flex flex-col overflow-hidden rounded-md border border-white/[0.07] bg-white/[0.025] transition-[transform,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.045]"
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
      aria-label={`Play ${game.title}`}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{ background: `linear-gradient(90deg, transparent, ${game.accent}, transparent)` }}
      />
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0B0F18]">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          <GameArt game={game} />
        </div>
        <span className="absolute left-3 top-3 rounded-sm bg-black/45 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 backdrop-blur-sm">
          {CATEGORY_LABELS[game.category]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">{game.title}</h3>
          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-sm bg-white/[0.06] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            Play <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{game.description}</p>
        <div className="mt-auto flex items-center gap-1.5 pt-4 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground/80">
          <Users className="h-3.5 w-3.5" />
          <span className="truncate">{game.mode}</span>
        </div>
      </div>
    </Link>
  );
}