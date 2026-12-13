import { cn } from "@/lib/utils";

const GLYPH = {
  wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
  bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
};

export default function ChessBoard({ state, legal, selected, lastMove, onSquare, flipped, checkSquare }) {
  const order = [];
  for (let i = 0; i < 64; i++) order.push(i);
  if (flipped) order.reverse();

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <div className="grid grid-cols-8 overflow-hidden rounded-sm border border-white/15 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.9)]">
        {order.map((sq) => {
          const row = Math.floor(sq / 8);
          const col = sq % 8;
          const light = (row + col) % 2 === 0;
          const piece = state.board[sq];
          const isSelected = selected === sq;
          const target = legal.some((m) => m.from === selected && m.to === sq);
          const isCapture = target && (state.board[sq] || legal.some((m) => m.from === selected && m.to === sq && m.ep));
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const inCheck = checkSquare === sq;

          return (
            <button
              key={sq}
              type="button"
              onClick={() => onSquare(sq)}
              aria-label={`${"abcdefgh"[col]}${8 - row}${piece ? ` ${piece}` : ""}`}
              className="relative aspect-square w-full focus-visible:outline-none"
              style={{ backgroundColor: light ? "#E8DAC2" : "#8B6A4B" }}
            >
              {isLast && <span className="pointer-events-none absolute inset-0" style={{ backgroundColor: "rgba(255,209,102,0.35)" }} />}
              {isSelected && <span className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 0 3px #FFD166" }} />}
              {inCheck && <span className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 0 3px #FF4D4D" }} />}

              {piece && (
                <span
                  className={cn(
                    "pointer-events-none absolute inset-0 flex items-center justify-center leading-none",
                    "text-[clamp(22px,5.4vw,40px)]"
                  )}
                  style={{
                    color: piece[0] === "w" ? "#FFFDF6" : "#191512",
                    textShadow: piece[0] === "w" ? "0 1px 1px rgba(0,0,0,0.45)" : "0 1px 1px rgba(255,255,255,0.22)",
                  }}
                >
                  {GLYPH[piece]}
                </span>
              )}

              {target && !isCapture && (
                <span className="pointer-events-none absolute left-1/2 top-1/2 h-[22%] w-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ backgroundColor: "rgba(16,21,31,0.4)" }} />
              )}
              {target && isCapture && (
                <span className="pointer-events-none absolute inset-[6%] rounded-full" style={{ boxShadow: "inset 0 0 0 4px rgba(16,21,31,0.45)" }} />
              )}

              {col === 0 && (
                <span className="pointer-events-none absolute left-0.5 top-0.5 text-[8px] font-bold" style={{ color: light ? "rgba(60,40,20,0.5)" : "rgba(255,255,255,0.45)" }}>
                  {8 - row}
                </span>
              )}
              {row === 7 && (
                <span className="pointer-events-none absolute bottom-0 right-1 text-[8px] font-bold" style={{ color: light ? "rgba(60,40,20,0.5)" : "rgba(255,255,255,0.45)" }}>
                  {"abcdefgh"[col]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}