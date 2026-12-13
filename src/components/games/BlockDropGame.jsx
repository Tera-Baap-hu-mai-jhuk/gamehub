import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { COLS, ROWS, collides, lockPiece, newState, rotateCW } from "@/lib/games/blockdrop";
import { useGameKeys } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

export default function BlockDropGame() {
  const report = useReport();
  const [game, setGame] = useState(() => newState());
  const [bestReported, setBestReported] = useState(false);

  const interval = Math.max(0.09, 0.82 - (game.level - 1) * 0.065);

  useEffect(() => {
    if (!game.started || game.paused || game.over) return undefined;
    const id = setInterval(() => {
      setGame((g) => {
        if (g.over || g.paused) return g;
        if (!collides(g.grid, g.piece.shape, g.piece.x, g.piece.y + 1)) {
          return { ...g, piece: { ...g.piece, y: g.piece.y + 1 } };
        }
        return lockPiece(g);
      });
    }, interval * 1000);
    return () => clearInterval(id);
  }, [interval, game.started, game.paused, game.over]);

  useEffect(() => {
    if (game.over && !bestReported) {
      report(game.score);
      setBestReported(true);
      sfx.lose();
    }
    if (!game.over) setBestReported(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.over]);

  const move = (dx) => {
    setGame((g) => {
      if (g.over || g.paused) return g;
      if (!collides(g.grid, g.piece.shape, g.piece.x + dx, g.piece.y)) {
        sfx.click();
        return { ...g, piece: { ...g.piece, x: g.piece.x + dx } };
      }
      return g;
    });
  };

  const rotate = () => {
    setGame((g) => {
      if (g.over || g.paused) return g;
      const shape = rotateCW(g.piece.shape);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(g.grid, shape, g.piece.x + kick, g.piece.y)) {
          sfx.flip();
          return { ...g, piece: { ...g.piece, shape, x: g.piece.x + kick } };
        }
      }
      return g;
    });
  };

  const softDrop = () => {
    setGame((g) => {
      if (g.over || g.paused) return g;
      if (!collides(g.grid, g.piece.shape, g.piece.x, g.piece.y + 1)) {
        return { ...g, piece: { ...g.piece, y: g.piece.y + 1 }, score: g.score + 1 };
      }
      return lockPiece(g);
    });
  };

  const hardDrop = () => {
    setGame((g) => {
      if (g.over || g.paused) return g;
      let y = g.piece.y;
      while (!collides(g.grid, g.piece.shape, g.piece.x, y + 1)) y++;
      sfx.bump();
      return lockPiece({ ...g, piece: { ...g.piece, y } });
    });
  };

  useGameKeys(
    (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") move(-1);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") move(1);
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") softDrop();
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") rotate();
      else if (e.key === " ") hardDrop();
      else if (e.key === "p" || e.key === "P") setGame((g) => ({ ...g, paused: !g.paused }));
    },
    true
  );

  const reset = () => {
    setGame({ ...newState(), started: true });
    setBestReported(false);
  };

  const display = game.grid.map((row) => row.slice());
  for (let r = 0; r < game.piece.shape.length; r++) {
    for (let c = 0; c < game.piece.shape[r].length; c++) {
      if (!game.piece.shape[r][c]) continue;
      const gy = game.piece.y + r;
      const gx = game.piece.x + c;
      if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) display[gy][gx] = game.piece.color;
    }
  }

  const nextCells = Array.from({ length: 4 }, () => new Array(4).fill(null));
  game.next.shape.forEach((row, r) => row.forEach((v, c) => {
    if (v) nextCells[r][c] = game.next.color;
  }));

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[560px] p-4">
        <Hud
          items={[
            { label: "Score", value: game.score },
            { label: "Lines", value: game.lines },
            { label: "Level", value: game.level },
          ]}
        >
          <MiniBtn onClick={() => setGame((g) => ({ ...g, paused: !g.paused }))} label={game.paused ? "Resume" : "Pause"}>
            {game.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {game.paused ? "Resume" : "Pause"}
          </MiniBtn>
          <MiniBtn onClick={reset} label="Restart block drop">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="flex items-start justify-center gap-4">
          <div className="relative w-full max-w-[300px]">
            <div
              className="grid gap-px overflow-hidden rounded-sm border border-white/15 bg-[#080C14] p-1"
              style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
            >
              {display.flatMap((row, r) =>
                row.map((color, c) => (
                  <div
                    key={`${r}-${c}`}
                    className="aspect-square rounded-[1px]"
                    style={{
                      backgroundColor: color || "rgba(255,255,255,0.035)",
                      boxShadow: color ? "inset 0 0 0 1px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.25)" : "none",
                    }}
                  />
                ))
              )}
            </div>
            <Overlay
              show={!game.started}
              title="Block Drop"
              subtitle="Fit the falling shapes together and clear full rows. The drop speeds up every ten lines."
              actionLabel="Start"
              onAction={() => setGame((g) => ({ ...g, started: true }))}
            />
            <Overlay
              show={game.over}
              title="Top out"
              subtitle={`${game.lines} lines cleared for ${game.score} points.`}
              actionLabel="Play again"
              onAction={reset}
            />
            <Overlay show={game.paused && !game.over} title="Paused" actionLabel="Resume" onAction={() => setGame((g) => ({ ...g, paused: false }))} />
          </div>

          <div className="w-[92px] shrink-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Next</p>
            <div className="mt-1.5 grid grid-cols-4 gap-px rounded-sm border border-white/10 bg-[#080C14] p-1">
              {nextCells.flatMap((row, r) =>
                row.map((color, c) => (
                  <div
                    key={`n-${r}-${c}`}
                    className="aspect-square rounded-[1px]"
                    style={{ backgroundColor: color || "transparent" }}
                  />
                ))
              )}
            </div>
            <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Controls</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              ← → move<br />↑ rotate<br />↓ soft drop<br />Space hard drop
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {[
            { label: "◀", onClick: () => move(-1), aria: "Move left" },
            { label: "↻", onClick: rotate, aria: "Rotate" },
            { label: "▶", onClick: () => move(1), aria: "Move right" },
            { label: "▼", onClick: softDrop, aria: "Soft drop" },
            { label: "⤓", onClick: hardDrop, aria: "Hard drop" },
          ].map((b) => (
            <button
              key={b.aria}
              type="button"
              onClick={b.onClick}
              aria-label={b.aria}
              className={cn(
                "focusable h-10 rounded-sm border border-white/15 bg-white/[0.05] text-sm font-bold text-foreground active:bg-primary active:text-primary-foreground"
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}