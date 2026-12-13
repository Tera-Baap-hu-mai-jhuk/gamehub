import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { SIZE, canMove, maxTile, move as slide, newGame } from "@/lib/games/game2048";
import { useGameKeys, useSwipe } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const TILES = {
  2: { bg: "#EDE4D3", fg: "#3B2C1C" },
  4: { bg: "#E8D7B7", fg: "#3B2C1C" },
  8: { bg: "#F2B179", fg: "#FFF7EC" },
  16: { bg: "#F0906A", fg: "#FFF7EC" },
  32: { bg: "#F2715B", fg: "#FFF7EC" },
  64: { bg: "#EE4E3B", fg: "#FFF7EC" },
  128: { bg: "#E9C46A", fg: "#3B2C1C" },
  256: { bg: "#E3B04B", fg: "#3B2C1C" },
  512: { bg: "#DDA02F", fg: "#FFF7EC" },
  1024: { bg: "#C98A1F", fg: "#FFF7EC" },
  2048: { bg: "#FFD166", fg: "#2A2008" },
};

export default function Game2048() {
  const report = useReport();
  const boardRef = useRef(null);
  const [grid, setGrid] = useState(() => newGame());
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [won, setWon] = useState(false);
  const [keepPlaying, setKeepPlaying] = useState(false);

  const apply = (dir) => {
    if (over || (won && !keepPlaying)) return;
    const res = slide(grid, dir);
    if (!res.moved) return;
    const nextScore = score + res.gained;
    setGrid(res.grid);
    setScore(nextScore);
    if (res.gained) sfx.eat();
    else sfx.click();
    if (!won && maxTile(res.grid) >= 2048) {
      setWon(true);
      report(nextScore);
      sfx.win();
      return;
    }
    if (!canMove(res.grid)) {
      setOver(true);
      report(nextScore);
      sfx.lose();
    }
  };

  useGameKeys(
    (e) => {
      const map = {
        ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
        a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down",
      };
      const dir = map[e.key];
      if (!dir) return;
      e.preventDefault();
      apply(dir);
    },
    true
  );

  useSwipe(boardRef, apply, !over);

  const reset = () => {
    setGrid(newGame());
    setScore(0);
    setOver(false);
    setWon(false);
    setKeepPlaying(false);
  };

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[520px] p-4">
        <Hud
          items={[
            { label: "Score", value: score },
            { label: "Best tile", value: maxTile(grid) },
          ]}
        >
          <MiniBtn onClick={reset} label="New 2048 game">
            <RotateCcw className="h-3.5 w-3.5" /> New game
          </MiniBtn>
        </Hud>

        <div className="relative mx-auto w-full max-w-[420px]">
          <div ref={boardRef} className="grid grid-cols-4 gap-2 rounded-md bg-white/[0.05] p-2 touch-none sm:gap-2.5 sm:p-2.5">
            {grid.flatMap((row, r) =>
              row.map((value, c) => {
                const style = TILES[value] || { bg: "#B98A2E", fg: "#FFF7EC" };
                return (
                  <div
                    key={`${r}-${c}`}
                    className={cn(
                      "grid aspect-square place-items-center rounded-sm font-display font-bold tabular-nums transition-colors",
                      value >= 1000 ? "text-xl sm:text-2xl" : value >= 100 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
                    )}
                    style={{
                      backgroundColor: value ? style.bg : "rgba(255,255,255,0.045)",
                      color: style.fg,
                    }}
                  >
                    {value || ""}
                  </div>
                );
              })
            )}
          </div>

          <Overlay
            show={won && !keepPlaying}
            title="2048 reached"
            subtitle={`You made it with ${score} points. Keep going for a bigger tile?`}
            actionLabel="Keep playing"
            onAction={() => setKeepPlaying(true)}
          >
            <button type="button" onClick={reset} className="ml-2 mt-4 text-xs font-semibold text-muted-foreground hover:text-foreground">
              Start over
            </button>
          </Overlay>

          <Overlay
            show={over}
            title="No moves left"
            subtitle={`Final score ${score}. The best tile was ${maxTile(grid)}.`}
            actionLabel="Play again"
            onAction={reset}
          />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {[
            { icon: ArrowLeft, dir: "left", label: "Slide left" },
            { icon: ArrowUp, dir: "up", label: "Slide up" },
            { icon: ArrowDown, dir: "down", label: "Slide down" },
            { icon: ArrowRight, dir: "right", label: "Slide right" },
          ].map(({ icon: Icon, dir, label }) => (
            <button
              key={dir}
              type="button"
              onClick={() => apply(dir)}
              aria-label={label}
              className="focusable grid h-10 place-items-center rounded-sm border border-white/15 bg-white/[0.05] text-foreground active:bg-primary active:text-primary-foreground"
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">Arrow keys / WASD, or swipe the board</p>
      </Panel>
    </div>
  );
}