import { useEffect, useState } from "react";
import { Eraser, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { conflicts, isComplete, newPuzzle } from "@/lib/games/sudoku";
import { useGameKeys } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const DIFFS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function SudokuGame() {
  const report = useReport();
  const [difficulty, setDifficulty] = useState("easy");
  const [puz, setPuz] = useState(() => newPuzzle("easy"));
  const [board, setBoard] = useState(() => puz.puzzle.slice());
  const [selected, setSelected] = useState(null);
  const [time, setTime] = useState(0);
  const [done, setDone] = useState(false);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    if (done) return undefined;
    const id = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [done, puz]);

  const start = (diff = difficulty) => {
    const p = newPuzzle(diff);
    setDifficulty(diff);
    setPuz(p);
    setBoard(p.puzzle.slice());
    setSelected(null);
    setTime(0);
    setDone(false);
    setMistakes(0);
  };

  const enter = (n) => {
    if (selected == null || done) return;
    if (puz.given[selected]) return;
    const next = board.slice();
    next[selected] = n;
    setBoard(next);
    if (n !== 0 && conflicts(next, selected)) {
      setMistakes((m) => m + 1);
      sfx.bump();
    } else {
      sfx.click();
    }
    if (isComplete(next)) {
      setDone(true);
      report(time);
      sfx.win();
    }
  };

  useGameKeys(
    (e) => {
      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        enter(Number(e.key));
        return;
      }
      if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        e.preventDefault();
        enter(0);
        return;
      }
      if (!e.key.startsWith("Arrow") || selected == null) return;
      e.preventDefault();
      const r = Math.floor(selected / 9);
      const c = selected % 9;
      let nr = r;
      let nc = c;
      if (e.key === "ArrowUp") nr = (r + 8) % 9;
      if (e.key === "ArrowDown") nr = (r + 1) % 9;
      if (e.key === "ArrowLeft") nc = (c + 8) % 9;
      if (e.key === "ArrowRight") nc = (c + 1) % 9;
      setSelected(nr * 9 + nc);
    },
    !done,
    []
  );

  const filled = board.filter(Boolean).length;

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[560px] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Difficulty" className="inline-flex rounded-sm border border-white/10 bg-white/[0.03] p-0.5">
            {DIFFS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => start(d.value)}
                aria-pressed={difficulty === d.value}
                className={cn(
                  "rounded-sm px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                  difficulty === d.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          <MiniBtn onClick={() => start()} label="New puzzle">
            <RotateCcw className="h-3.5 w-3.5" /> New puzzle
          </MiniBtn>
        </div>

        <Hud
          items={[
            { label: "Time", value: fmt(time) },
            { label: "Filled", value: `${filled}/81` },
            { label: "Mistakes", value: mistakes },
          ]}
        />

        <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-sm border border-white/25">
          <div className="grid grid-cols-9">
            {board.map((value, i) => {
              const r = Math.floor(i / 9);
              const c = i % 9;
              const given = puz.given[i];
              const bad = value !== 0 && conflicts(board, i);
              const isSel = selected === i;
              const sameRow = selected != null && Math.floor(selected / 9) === r;
              const sameCol = selected != null && selected % 9 === c;
              const sameBox =
                selected != null &&
                Math.floor(Math.floor(selected / 9) / 3) === Math.floor(r / 3) &&
                Math.floor((selected % 9) / 3) === Math.floor(c / 3);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-label={`Row ${r + 1} column ${c + 1}${value ? `, ${value}` : ", empty"}`}
                  className={cn(
                    "relative grid aspect-square place-items-center border-b border-r border-white/[0.1] text-[clamp(13px,3.4vw,19px)] font-semibold tabular-nums transition-colors",
                    c === 2 || c === 5 ? "border-r-2 border-r-white/30" : "",
                    r === 2 || r === 5 ? "border-b-2 border-b-white/30" : "",
                    c === 8 ? "border-r-0" : "",
                    r === 8 ? "border-b-0" : "",
                    bad ? "bg-red-500/15 text-red-300" : given ? "text-foreground" : "text-primary",
                    !bad && isSel ? "bg-[rgba(255,209,102,0.28)]" : !bad && (sameRow || sameCol || sameBox) ? "bg-white/[0.05]" : ""
                  )}
                >
                  {value || ""}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto mt-3 grid max-w-[430px] grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => enter(n)}
              className="focusable h-11 rounded-sm border border-white/15 bg-white/[0.05] font-display text-lg font-bold text-foreground active:bg-primary active:text-primary-foreground"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => enter(0)}
            className="focusable col-span-1 grid h-11 place-items-center rounded-sm border border-white/15 bg-white/[0.05] text-muted-foreground active:bg-primary active:text-primary-foreground"
            aria-label="Erase cell"
          >
            <Eraser className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Select a cell, then type or tap 1–9. Arrow keys move around the grid.
        </p>

        <Overlay
          show={done}
          title="Puzzle solved"
          subtitle={`${difficulty} puzzle finished in ${fmt(time)} with ${mistakes} mistake${mistakes === 1 ? "" : "s"}.`}
          actionLabel="New puzzle"
          onAction={() => start()}
        />
      </Panel>
    </div>
  );
}