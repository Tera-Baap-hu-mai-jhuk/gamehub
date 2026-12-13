import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Segmented } from "@/components/games/Controls";
import { useReport } from "@/components/games/GameShell";
import { COLS, ROWS, chooseBotMove, drop, emptyBoard, winnerOf } from "@/lib/games/connect4";
import { useGameKeys } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

export default function ConnectFourGame() {
  const report = useReport();
  const [mode, setMode] = useState("bot");
  const [difficulty, setDifficulty] = useState("medium");
  const [board, setBoard] = useState(emptyBoard);
  const [turn, setTurn] = useState("R");
  const [score, setScore] = useState({ R: 0, Y: 0, draw: 0 });
  const [hover, setHover] = useState(3);
  const [thinking, setThinking] = useState(false);

  const result = winnerOf(board);
  const over = !!result;
  const humanTurn = mode === "local" || turn === "R";

  const place = (col) => {
    if (over) return;
    if (mode === "bot" && turn !== "R") return;
    const next = drop(board, col, turn);
    if (!next) return;
    setBoard(next);
    setTurn(turn === "R" ? "Y" : "R");
    setHover(col);
    sfx.click();
  };

  useEffect(() => {
    if (mode !== "bot" || over || turn !== "Y") {
      setThinking(false);
      return undefined;
    }
    setThinking(true);
    const id = setTimeout(() => {
      const col = chooseBotMove(board, "Y", difficulty);
      setThinking(false);
      if (col == null) return;
      const next = drop(board, col, "Y");
      if (!next) return;
      setBoard(next);
      setTurn("R");
      setHover(col);
      sfx.click();
    }, 420);
    return () => clearTimeout(id);
  }, [board, turn, mode, difficulty, over]);

  useEffect(() => {
    if (!result) return;
    if (result.player === "draw") {
      setScore((s) => ({ ...s, draw: s.draw + 1 }));
      sfx.bump();
    } else {
      setScore((s) => ({ ...s, [result.player]: s[result.player] + 1 }));
      if (mode === "bot" && result.player === "R") {
        report(1);
        sfx.win();
      } else if (mode === "bot") {
        sfx.lose();
      } else {
        sfx.win();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.player]);

  useGameKeys(
    (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setHover((h) => Math.max(0, h - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setHover((h) => Math.min(COLS - 1, h + 1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        place(hover);
      }
    },
    !over && humanTurn,
    ["ArrowLeft", "ArrowRight", "Enter", " "]
  );

  const reset = () => {
    setBoard(emptyBoard());
    setTurn("R");
  };

  const status = result
    ? result.player === "draw"
      ? "Board full — draw."
      : `${result.player === "R" ? "Red" : "Yellow"} wins!`
    : thinking
    ? "Bot is thinking…"
    : mode === "bot"
    ? turn === "R"
      ? "Your turn — drop a red disc"
      : "Bot's turn"
    : `${turn === "R" ? "Red" : "Yellow"}'s turn`;

  const winSet = new Set((result?.cells || []).map(([c, r]) => `${c}-${r}`));

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[620px] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Segmented
            label="Mode"
            value={mode}
            onChange={(v) => {
              setMode(v);
              reset();
            }}
            options={[
              { value: "bot", label: "Play vs bot" },
              { value: "local", label: "2 players" },
            ]}
          />
          {mode === "bot" && (
            <Segmented
              label="Difficulty"
              value={difficulty}
              onChange={setDifficulty}
              options={[
                { value: "easy", label: "Easy" },
                { value: "medium", label: "Medium" },
                { value: "hard", label: "Hard" },
              ]}
            />
          )}
          <button
            type="button"
            onClick={reset}
            className="focusable ml-auto inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/10 px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        <div className="mb-3 flex items-center gap-2 text-xs">
          <span className="font-semibold">{status}</span>
          {thinking && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
            <ChevronLeft className="h-3 w-3" /> <ChevronRight className="h-3 w-3" /> Enter to drop
          </span>
        </div>

        <div className="rounded-md bg-[#16203A] p-2 sm:p-3">
          <div className="mb-1.5 grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                type="button"
                onClick={() => place(c)}
                onMouseEnter={() => setHover(c)}
                aria-label={`Drop in column ${c + 1}`}
                className={cn(
                  "h-6 rounded-sm text-[10px] font-bold transition-colors sm:h-7",
                  hover === c && humanTurn && !over ? "bg-[rgba(255,209,102,0.3)] text-primary" : "text-transparent hover:bg-white/5"
                )}
              >
                ▼
              </button>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: COLS * ROWS }, (_, i) => {
              const c = i % COLS;
              const r = ROWS - 1 - Math.floor(i / COLS);
              const disc = board[c] && board[c][r] ? board[c][r] : null;
              const winning = winSet.has(`${c}-${r}`);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => place(c)}
                  onMouseEnter={() => setHover(c)}
                  aria-label={`Column ${c + 1}, row ${r + 1}${disc ? `, ${disc === "R" ? "red" : "yellow"}` : ", empty"}`}
                  className="relative aspect-square rounded-full border border-white/[0.06] bg-[#0B0F18] transition-colors hover:bg-[#0D1320]"
                >
                  {disc && (
                    <span
                      className={cn(
                        "absolute inset-[7%] rounded-full shadow-[inset_0_-3px_6px_rgba(0,0,0,0.3)]",
                        winning && "ring-2 ring-primary ring-offset-2 ring-offset-[#0B0F18]"
                      )}
                      style={{ backgroundColor: disc === "R" ? "#E5484D" : "#FFC145" }}
                    />
                  )}
                  {!disc && hover === c && humanTurn && !over && (
                    <span
                      className="absolute inset-[16%] rounded-full opacity-25"
                      style={{ backgroundColor: turn === "R" ? "#E5484D" : "#FFC145" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Red", value: score.R, color: "#E5484D" },
            { label: "Draws", value: score.draw, color: "#8A94A6" },
            { label: "Yellow", value: score.Y, color: "#FFC145" },
          ].map((s) => (
            <div key={s.label} className="rounded-sm border border-white/[0.07] bg-white/[0.02] py-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">{s.label}</p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums" style={{ color: s.color }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}