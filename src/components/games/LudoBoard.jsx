import { COLORS, HOME_LANES, SAFE, STARTS, TRACK, YARD_SPOTS, tokenPoint } from "@/lib/games/ludo";

const pct = (n) => `${(n / 15) * 100}%`;

function cellStyle(r, c, w = 1, h = 1) {
  return { left: pct(c), top: pct(r), width: pct(w), height: pct(h) };
}

const YARD_ORIGINS = [
  [0, 0],
  [0, 9],
  [9, 9],
  [9, 0],
];

export default function LudoBoard({ game, moves, onToken }) {
  const tokens = [];
  game.players.forEach((p, pi) => {
    p.tokens.forEach((pos, ti) => {
      const pt = tokenPoint(p.seat, ti, pos);
      tokens.push({ pi, ti, pos, ...pt, color: p.color, isBot: p.isBot });
    });
  });

  const groups = {};
  tokens.forEach((t, i) => {
    const key = `${t.r.toFixed(2)}:${t.c.toFixed(2)}`;
    (groups[key] = groups[key] || []).push(i);
  });
  const offsets = {};
  Object.values(groups).forEach((list) => {
    list.forEach((idx, k) => {
      const angle = (k / list.length) * Math.PI * 2;
      offsets[idx] = list.length > 1 ? { dr: Math.sin(angle) * 0.2, dc: Math.cos(angle) * 0.2 } : { dr: 0, dc: 0 };
    });
  });

  const legalTokens = new Set(moves.map((m) => m.token));
  const currentHuman = !game.players[game.turn].isBot;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-sm border border-white/15 bg-[#0E131E] shadow-[0_24px_70px_-34px_rgba(0,0,0,0.95)]">
      {/* yards */}
      {COLORS.map((color, seat) => {
        const [r0, c0] = YARD_ORIGINS[seat];
        return (
          <div key={color.key} className="absolute" style={cellStyle(r0, c0, 6, 6)}>
            <div className="absolute inset-[4%] rounded-[10%]" style={{ backgroundColor: color.hex }} />
            <div className="absolute inset-[18%] rounded-[8%] bg-[#F6F1E7]" />
            <div className="absolute inset-[4%] rounded-[10%] border border-white/30" />
          </div>
        );
      })}

      {/* yard token spots */}
      {COLORS.map((color, seat) =>
        YARD_SPOTS[seat].map(([r, c], i) => (
          <div
            key={`${seat}-${i}`}
            className="absolute rounded-full border-2"
            style={{
              ...cellStyle(r + 0.5, c + 0.5, 1.05, 1.05),
              transform: "translate(-50%,-50%)",
              borderColor: color.hex,
              backgroundColor: color.soft,
            }}
          />
        ))
      )}

      {/* centre plate */}
      <div className="absolute" style={cellStyle(6, 6, 3, 3)}>
        <div className="absolute inset-0 bg-[#121824]" />
        <div className="absolute inset-[2%] border border-white/10" />
        <div className="absolute left-1/2 top-1/2 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rotate-45 overflow-hidden">
          <span className="absolute inset-0" style={{ backgroundColor: COLORS[0].hex, clipPath: "polygon(0 0,100% 0,50% 50%)" }} />
          <span className="absolute inset-0" style={{ backgroundColor: COLORS[1].hex, clipPath: "polygon(100% 0,100% 100%,50% 50%)" }} />
          <span className="absolute inset-0" style={{ backgroundColor: COLORS[2].hex, clipPath: "polygon(100% 100%,0 100%,50% 50%)" }} />
          <span className="absolute inset-0" style={{ backgroundColor: COLORS[3].hex, clipPath: "polygon(0 100%,0 0,50% 50%)" }} />
        </div>
      </div>

      {/* home lanes */}
      {HOME_LANES.map((lane, seat) =>
        lane.map(([r, c], i) => (
          <div
            key={`lane-${seat}-${i}`}
            className="absolute border border-[#0E131E]"
            style={{ ...cellStyle(r, c), backgroundColor: COLORS[seat].hex }}
          />
        ))
      )}

      {/* shared track */}
      {TRACK.map(([r, c], gi) => {
        const startSeat = STARTS.indexOf(gi);
        const safe = SAFE.has(gi);
        return (
          <div
            key={`track-${gi}`}
            className="absolute flex items-center justify-center border border-[#0E131E]"
            style={{
              ...cellStyle(r, c),
              backgroundColor: startSeat >= 0 ? COLORS[startSeat].hex : "#F6F1E7",
            }}
          >
            {safe && (
              <span
                className="text-[7px] leading-none sm:text-[9px]"
                style={{ color: startSeat >= 0 ? "rgba(20,16,10,0.55)" : "#B0A38C" }}
              >
                ★
              </span>
            )}
          </div>
        );
      })}

      {/* tokens */}
      {tokens.map((t, idx) => {
        const off = offsets[idx] || { dr: 0, dc: 0 };
        const r = t.r + off.dr;
        const c = t.c + off.dc;
        const selectable = currentHuman && t.pi === game.turn && legalTokens.has(t.ti) && !game.winner;
        return (
          <button
            key={`token-${t.pi}-${t.ti}`}
            type="button"
            onClick={() => selectable && onToken(t.pi, t.ti)}
            disabled={!selectable}
            aria-label={`${t.color.name} token ${t.ti + 1}${selectable ? ", can move" : ""}`}
            className="absolute z-20 rounded-full border-2 transition-transform"
            style={{
              left: pct(c),
              top: pct(r),
              width: "4.4%",
              aspectRatio: "1 / 1",
              transform: `translate(-50%,-50%) ${selectable ? "scale(1.18)" : "scale(1)"}`,
              backgroundColor: t.color.hex,
              borderColor: selectable ? "#FFD166" : "rgba(255,255,255,0.85)",
              boxShadow: selectable
                ? "0 0 0 3px rgba(255,209,102,0.35), 0 3px 6px rgba(0,0,0,0.45)"
                : "0 2px 5px rgba(0,0,0,0.45)",
              cursor: selectable ? "pointer" : "default",
            }}
          >
            <span className="absolute inset-[26%] rounded-full bg-white/40" />
          </button>
        );
      })}
    </div>
  );
}