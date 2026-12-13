import { useEffect, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Segmented } from "@/components/games/Controls";
import { useReport } from "@/components/games/GameShell";
import { chooseMove, emptyBoard, winnerOf } from "@/lib/games/tictactoe";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

export default function TicTacToeGame() {
  const report = useReport();
  const [mode, setMode] = useState("bot");
  const [difficulty, setDifficulty] = useState("hard");
  const [board, setBoard] = useState(emptyBoard);
  const [turn, setTurn] = useState("X");
  const [score, setScore] = useState({ X: 0, O: 0, draw: 0 });
  const [thinking, setThinking] = useState(false);

  const result = winnerOf(board);
  const over = !!result;

  useEffect(() => {
    if (mode !== "bot" || over || turn !== "O") {
      setThinking(false);
      return undefined;
    }
    setThinking(true);
    const id = setTimeout(() => {
      const move = chooseMove(board, "O", difficulty);
      setThinking(false);
      if (move == null) return;
      const next = board.slice();
      next[move] = "O";
      setBoard(next);
      setTurn("X");
      sfx.click();
    }, 380);
    return () => clearTimeout(id);
  }, [board, turn, mode, difficulty, over]);

  useEffect(() => {
    if (!result) return;
    if (result.player === "draw") {
      setScore((s) => ({ ...s, draw: s.draw + 1 }));
      sfx.bump();
    } else {
      setScore((s) => ({ ...s, [result.player]: s[result.player] + 1 }));
      if (mode === "bot" && result.player === "X") {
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

  const play = (i) => {
    if (over || board[i]) return;
    if (mode === "bot" && turn !== "X") return;
    const next = board.slice();
    next[i] = turn;
    setBoard(next);
    setTurn(turn === "X" ? "O" : "X");
    sfx.click();
  };

  const reset = () => {
    setBoard(emptyBoard());
    setTurn("X");
  };

  const status = result
    ? result.player === "draw"
      ? "Draw — nobody lined up three."
      : `${result.player} wins!`
    : thinking
    ? "Bot is thinking…"
    : mode === "bot"
    ? turn === "X"
      ? "Your turn — place an X"
      : "Bot's turn"
    : `${turn}'s turn`;

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[560px] p-4">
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
                { value: "hard", label: "Hard" },
              ]}
            />
          )}
          <button
            type="button"
            onClick={reset}
            className="focusable ml-auto inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/10 px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset board
          </button>
        </div>

        <div className="mb-3 flex items-center gap-2 text-xs">
          <span className="font-semibold">{status}</span>
          {thinking && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          <span className="ml-auto text-[11px] text-muted-foreground">
            {mode === "bot" ? `Bot: ${difficulty === "hard" ? "unbeatable" : "easy"}` : "Pass and play"}
          </span>
        </div>

        <div className="mx-auto grid aspect-square w-full max-w-[420px] grid-cols-3 gap-2">
          {board.map((cell, i) => {
            const winning = result?.line?.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => play(i)}
                aria-label={`Square ${i + 1}${cell ? `: ${cell}` : ", empty"}`}
                className={cn(
                  "focusable grid place-items-center rounded-sm border border-white/10 bg-white/[0.04] font-display text-[clamp(38px,9vw,64px)] font-bold leading-none transition-colors",
                  !cell && !over && "hover:bg-white/[0.08]",
                  winning && "border-primary bg-[rgba(255,209,102,0.18)]"
                )}
                style={{ color: cell === "X" ? "#FFD166" : cell === "O" ? "#7C5CFF" : undefined }}
              >
                {cell || ""}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "X", value: score.X, color: "#FFD166" },
            { label: "Draws", value: score.draw, color: "#8A94A6" },
            { label: "O", value: score.O, color: "#7C5CFF" },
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