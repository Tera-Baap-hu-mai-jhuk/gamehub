import { useEffect, useState } from "react";
import { Bomb, Flag, FlagOff, RotateCcw, Timer } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { LEVELS, createGame, minesRemaining, reveal, toggleFlag } from "@/lib/games/minesweeper";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const NUMBER_COLORS = ["", "#7CC7FF", "#7BE3A8", "#FFD166", "#FF9E5E", "#FF6B8B", "#C9A7FF", "#E8EEF7", "#A7B4C8"];

export default function MinesweeperGame() {
  const report = useReport();
  const [level, setLevel] = useState("easy");
  const [game, setGame] = useState(() => createGame("easy"));
  const [time, setTime] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!game.started || game.over) return undefined;
    const id = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [game.started, game.over]);

  const start = (nextLevel = level) => {
    setLevel(nextLevel);
    setGame(createGame(nextLevel));
    setTime(0);
    setReported(false);
    setFlagMode(false);
  };

  const onReveal = (i) => {
    if (game.over) return;
    const next = reveal(game, i);
    setGame(next);
    if (next.won && !reported) {
      report(time);
      setReported(true);
      sfx.win();
    } else if (next.over && !next.won) {
      sfx.lose();
    } else if (next.cells[i]?.revealed && !next.over) {
      sfx.click();
    }
  };

  const onFlag = (i) => {
    if (game.over) return;
    setGame(toggleFlag(game, i));
    sfx.flip();
  };

  const cells = game.cells;
  const maxW = game.cols * 34;

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[640px] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Difficulty" className="inline-flex rounded-sm border border-white/10 bg-white/[0.03] p-0.5">
            {Object.entries(LEVELS).map(([key, conf]) => (
              <button
                key={key}
                type="button"
                onClick={() => start(key)}
                aria-pressed={level === key}
                className={cn(
                  "rounded-sm px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                  level === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {conf.label}
              </button>
            ))}
          </div>
          <MiniBtn onClick={() => setFlagMode((f) => !f)} label="Toggle flag mode">
            {flagMode ? <Flag className="h-3.5 w-3.5" /> : <FlagOff className="h-3.5 w-3.5" />}
            {flagMode ? "Flag mode on" : "Flag mode off"}
          </MiniBtn>
          <MiniBtn onClick={() => start()} label="Restart minesweeper">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </div>

        <Hud
          items={[
            { label: "Mines", value: minesRemaining(game) },
            { label: "Size", value: `${game.cols}×${game.rows}` },
          ]}
        >
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-sm font-bold tabular-nums">
            <Timer className="h-3.5 w-3.5 text-muted-foreground" /> {time}s
          </span>
        </Hud>

        <div className="relative mx-auto w-full" style={{ maxWidth: maxW }}>
          <div
            className="grid gap-px overflow-hidden rounded-sm border border-white/15 bg-[#0A0F18] p-px"
            style={{ gridTemplateColumns: `repeat(${game.cols}, minmax(0, 1fr))` }}
          >
            {cells.map((cell, i) => {
              const lost = game.over && !game.won && cell.mine;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => (flagMode ? onFlag(i) : onReveal(i))}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    onFlag(i);
                  }}
                  aria-label={`Cell ${i + 1}${cell.flagged ? ", flagged" : cell.revealed ? `, ${cell.mine ? "mine" : `${cell.count} nearby`}` : ", hidden"}`}
                  className={cn(
                    "grid aspect-square place-items-center text-[11px] font-bold leading-none transition-colors sm:text-xs",
                    cell.revealed ? "bg-[#161D2B]" : "bg-[#2A3448] hover:bg-[#344158]",
                    lost && "bg-[#5A1620]",
                    cell.revealed && cell.mine && !lost && "bg-[#3A1A20]"
                  )}
                  style={{ color: NUMBER_COLORS[cell.count] }}
                >
                  {cell.revealed ? (
                    cell.mine ? (
                      <Bomb className="h-3 w-3 text-[#FF6B6B]" />
                    ) : cell.count ? (
                      cell.count
                    ) : (
                      ""
                    )
                  ) : cell.flagged ? (
                    <Flag className="h-3 w-3 text-primary" />
                  ) : (
                    ""
                  )}
                </button>
              );
            })}
          </div>

          <Overlay
            show={game.won}
            title="Board cleared"
            subtitle={`All safe squares revealed in ${time} seconds.`}
            actionLabel="Play again"
            onAction={() => start()}
          />
          <Overlay
            show={game.over && !game.won}
            title="Boom"
            subtitle="You hit a mine. The board is revealed — try a fresh one."
            actionLabel="Play again"
            onAction={() => start()}
          />
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Click to reveal · right-click (or flag mode) to mark · the first click is always safe
        </p>
      </Panel>
    </div>
  );
}