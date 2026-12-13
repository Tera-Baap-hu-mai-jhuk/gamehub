import { useEffect, useMemo, useState } from "react";
import { Bot, FlipHorizontal2, Loader2, Undo2, Users } from "lucide-react";
import Panel from "@/components/games/Panel";
import ChessBoard from "@/components/games/ChessBoard";
import { Segmented, Select, Toolbar } from "@/components/games/Controls";
import { useReport } from "@/components/games/GameShell";
import {
  PROMO,
  applyMove,
  chooseBotMove,
  findKing,
  legalMoves,
  newGame,
  positionKey,
  status,
  toSan,
} from "@/lib/games/chess";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const PROMO_GLYPH = { Q: "♕", R: "♖", B: "♗", N: "♘" };

export default function ChessGame() {
  const report = useReport();
  const [mode, setMode] = useState("bot");
  const [difficulty, setDifficulty] = useState("medium");
  const [humanColor, setHumanColor] = useState("w");
  const [flipped, setFlipped] = useState(false);
  const [snapshots, setSnapshots] = useState(() => [newGame()]);
  const [sans, setSans] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [thinking, setThinking] = useState(false);

  const state = snapshots[snapshots.length - 1];
  const legal = useMemo(() => legalMoves(state), [state]);
  const repetition = useMemo(() => {
    const key = positionKey(state);
    return snapshots.filter((s) => positionKey(s) === key).length;
  }, [snapshots, state]);
  const st = useMemo(() => status(state, repetition), [state, repetition]);
  const checkSquare = st.check ? findKing(state.board, state.turn) : -1;
  const humanTurn = mode === "local" || state.turn === humanColor;

  const playMove = (move) => {
    if (st.over) return;
    const mover = state.turn;
    const san = toSan(state, move, legal);
    const next = applyMove(state, move);
    const nextSnapshots = [...snapshots, next];
    const nextRep = nextSnapshots.filter((s) => positionKey(s) === positionKey(next)).length;
    const nextStatus = status(next, nextRep);

    setSnapshots(nextSnapshots);
    setSans((prev) => [...prev, san]);
    setLastMove({ from: move.from, to: move.to });
    setSelected(null);
    setPromotion(null);

    if (state.board[move.to] || move.ep) sfx.capture();
    else sfx.move();

    if (nextStatus.over) {
      if (nextStatus.result === "checkmate") {
        if (mode === "bot" && mover === humanColor) report(1);
        if (mode === "local" || mover === humanColor) sfx.win();
        else sfx.lose();
      }
    }
  };

  useEffect(() => {
    if (mode !== "bot" || st.over || state.turn === humanColor) {
      setThinking(false);
      return undefined;
    }
    setThinking(true);
    let cancelled = false;
    const id = setTimeout(() => {
      if (cancelled) return;
      const move = chooseBotMove(state, difficulty);
      setThinking(false);
      if (!cancelled && move) playMove(move);
    }, 420);
    return () => {
      cancelled = true;
      clearTimeout(id);
      setThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, mode, difficulty, humanColor, st.over]);

  const startNew = (opts = {}) => {
    const nextMode = opts.mode ?? mode;
    const nextColor = opts.color ?? humanColor;
    setMode(nextMode);
    setHumanColor(nextColor);
    if (opts.difficulty) setDifficulty(opts.difficulty);
    setSnapshots([newGame()]);
    setSans([]);
    setLastMove(null);
    setSelected(null);
    setPromotion(null);
    setThinking(false);
    setFlipped(nextMode === "bot" ? nextColor === "b" : false);
  };

  const undo = () => {
    if (snapshots.length < 2) return;
    let next = snapshots.slice(0, -1);
    let nextSans = sans.slice(0, -1);
    if (mode === "bot" && next.length > 1 && next[next.length - 1].turn !== humanColor) {
      next = next.slice(0, -1);
      nextSans = nextSans.slice(0, -1);
    }
    setSnapshots(next);
    setSans(nextSans);
    setSelected(null);
    setPromotion(null);
    setLastMove(null);
    sfx.flip();
  };

  const onSquare = (sq) => {
    if (st.over || !humanTurn) return;
    const targets = selected != null ? legal.filter((m) => m.from === selected && m.to === sq) : [];
    if (targets.length) {
      if (targets.some((m) => m.promo)) {
        setPromotion({ from: selected, to: sq });
        return;
      }
      playMove(targets[0]);
      return;
    }
    const piece = state.board[sq];
    if (piece && piece[0] === state.turn) {
      setSelected(sq);
      sfx.click();
    } else {
      setSelected(null);
    }
  };

  const turnLabel = state.turn === "w" ? "White" : "Black";
  let statusText = `${turnLabel} to move`;
  if (st.over) {
    if (st.result === "checkmate") statusText = `Checkmate — ${state.turn === "w" ? "Black" : "White"} wins`;
    else if (st.result === "stalemate") statusText = "Stalemate — draw";
    else statusText = `Draw — ${st.reason}`;
  } else if (st.check) {
    statusText = `${turnLabel} is in check`;
  } else if (thinking) {
    statusText = "Bot is thinking…";
  }

  const rows = [];
  for (let i = 0; i < sans.length; i += 2) rows.push([sans[i], sans[i + 1]]);

  return (
    <div className="space-y-4">
      <Panel className="p-3 sm:p-4">
        <Toolbar className="mb-3">
          <Segmented
            label="Game mode"
            value={mode}
            onChange={(v) => startNew({ mode: v })}
            options={[
              { value: "bot", label: "Play vs bot" },
              { value: "local", label: "2 players" },
            ]}
          />
          {mode === "bot" && (
            <>
              <Select
                label="Bot difficulty"
                value={difficulty}
                onChange={(v) => setDifficulty(v)}
                options={[
                  { value: "easy", label: "Easy bot" },
                  { value: "medium", label: "Medium bot" },
                  { value: "hard", label: "Hard bot" },
                ]}
              />
              <Select
                label="Your colour"
                value={humanColor}
                onChange={(v) => startNew({ color: v })}
                options={[
                  { value: "w", label: "Play White" },
                  { value: "b", label: "Play Black" },
                ]}
              />
            </>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={undo}
              disabled={snapshots.length < 2}
              className="focusable inline-flex h-8 items-center gap-1 rounded-sm border border-white/10 px-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="focusable inline-flex h-8 items-center gap-1 rounded-sm border border-white/10 px-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" /> Flip
            </button>
          </div>
        </Toolbar>

        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span
            className="h-2.5 w-2.5 rounded-full border border-white/30"
            style={{ backgroundColor: state.turn === "w" ? "#FFFDF6" : "#191512" }}
          />
          <span className={cn("font-semibold", st.check && !st.over && "text-red-400")}>{statusText}</span>
          {thinking && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {mode === "bot" ? <Bot className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
            {mode === "bot" ? `You are ${humanColor === "w" ? "White" : "Black"}` : "Pass and play"}
          </span>
        </div>

        <div className="relative">
          <ChessBoard
            state={state}
            legal={legal}
            selected={selected}
            lastMove={lastMove}
            onSquare={onSquare}
            flipped={flipped}
            checkSquare={checkSquare}
          />

          {promotion && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 p-4">
              <div className="w-full max-w-[260px] rounded-md border border-white/15 bg-[#121826] p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Promote pawn to</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {PROMO.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => playMove({ ...promotion, promo: p })}
                      className="focusable grid aspect-square place-items-center rounded-sm border border-white/10 bg-white/[0.05] text-2xl text-[#FFFDF6] hover:bg-primary hover:text-primary-foreground"
                    >
                      {PROMO_GLYPH[p]}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPromotion(null)}
                  className="mt-3 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {st.over && (
            <div className="absolute inset-x-0 bottom-3 mx-auto w-max max-w-[90%] rounded-sm bg-[#0B0F18]/95 px-4 py-2 text-center text-sm font-semibold text-foreground shadow-lg">
              {statusText}
              <button
                type="button"
                onClick={() => startNew()}
                className="ml-3 text-xs font-bold text-primary hover:underline"
              >
                New game
              </button>
            </div>
          )}
        </div>
      </Panel>

      <Panel className="p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Moves</h2>
          <span className="text-[11px] text-muted-foreground/60">SAN notation</span>
        </div>
        {rows.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">No moves yet. White starts.</p>
        ) : (
          <ol className="mt-2 max-h-40 space-y-0.5 overflow-y-auto pr-1 font-mono text-xs">
            {rows.map(([white, black], i) => (
              <li key={i} className="grid grid-cols-[28px_1fr_1fr] gap-2 rounded-sm px-1 py-0.5 odd:bg-white/[0.03]">
                <span className="text-muted-foreground/60">{i + 1}.</span>
                <span>{white}</span>
                <span className="text-muted-foreground">{black || ""}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}