import { useEffect, useState } from "react";
import { Bot, Loader2 } from "lucide-react";
import Panel from "@/components/games/Panel";
import LudoBoard from "@/components/games/LudoBoard";
import { Segmented, Select, Toolbar } from "@/components/games/Controls";
import { useReport } from "@/components/games/GameShell";
import {
  COLORS,
  applyMove,
  chooseBotMove,
  createGame,
  finishedCount,
  passTurn,
  roll,
  rollDie,
} from "@/lib/games/ludo";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Die({ value }) {
  const on = new Set(PIPS[value] || []);
  return (
    <div className="grid h-14 w-14 grid-cols-3 grid-rows-3 gap-0.5 rounded-sm border border-white/20 bg-[#F6F1E7] p-1.5">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={cn("rounded-full", on.has(i) ? "bg-[#161C28]" : "bg-transparent")} />
      ))}
    </div>
  );
}

export default function LudoGame() {
  const report = useReport();
  const [setup, setSetup] = useState({ players: 2, color: 0, difficulty: "medium" });
  const [game, setGame] = useState(() => createGame({ playerCount: 2, humanSeat: 0, difficulty: "medium" }));
  const [moves, setMoves] = useState([]);
  const [lastDie, setLastDie] = useState(null);
  const [thinking, setThinking] = useState(false);

  const humanIndex = game.players.findIndex((p) => !p.isBot);
  const current = game.players[game.turn];
  const humanTurn = !current.isBot && !game.winner;

  const restart = (patch = {}) => {
    const next = { ...setup, ...patch };
    setSetup(next);
    setGame(createGame({ playerCount: next.players, humanSeat: next.color, difficulty: next.difficulty }));
    setMoves([]);
    setLastDie(null);
    setThinking(false);
  };

  const doRoll = () => {
    if (game.winner != null || game.dice !== null) return;
    const die = rollDie();
    const res = roll(game, die);
    setLastDie(die);
    setGame(res.state);
    setMoves(res.moves);
    sfx.dice();
  };

  // bots roll and choose on their own
  useEffect(() => {
    if (game.winner != null || !current.isBot) return undefined;
    let id;
    if (game.dice === null) {
      setThinking(true);
      id = setTimeout(() => {
        setThinking(false);
        doRoll();
      }, 700);
    } else if (moves.length) {
      setThinking(true);
      id = setTimeout(() => {
        const mv = chooseBotMove(game, game.turn, moves, game.difficulty);
        setThinking(false);
        if (mv) {
          setGame(applyMove(game, game.turn, mv, game.dice));
          setMoves([]);
          sfx.move();
        }
      }, 620);
    }
    return () => {
      clearTimeout(id);
      setThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, moves]);

  // no legal move: pass on after a readable pause
  useEffect(() => {
    if (game.winner != null || game.dice === null || moves.length) return undefined;
    const id = setTimeout(() => {
      setGame(passTurn(game));
      setMoves([]);
    }, 900);
    return () => clearTimeout(id);
  }, [game, moves]);

  useEffect(() => {
    if (game.winner == null) return;
    if (!game.players[game.winner].isBot) {
      report(1);
      sfx.win();
    } else {
      sfx.lose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.winner]);

  const onToken = (pi, ti) => {
    if (!humanTurn || pi !== game.turn) return;
    const mv = moves.find((m) => m.token === ti);
    if (!mv) return;
    setGame(applyMove(game, game.turn, mv, game.dice));
    setMoves([]);
    sfx.move();
  };

  const statusText = (() => {
    if (game.winner != null) return `${game.players[game.winner].color.name} wins!`;
    if (thinking) return `${current.color.name} is thinking…`;
    if (!humanTurn) return `${current.color.name} is rolling…`;
    if (game.dice === null) return "Your turn — roll the die";
    if (!moves.length) return `Rolled ${game.dice} — no legal move`;
    return `Rolled ${game.dice} — choose a highlighted token`;
  })();

  return (
    <div className="space-y-4">
      <Panel className="p-3 sm:p-4">
        <Toolbar className="mb-3">
          <Segmented
            label="Players"
            value={setup.players}
            onChange={(v) => restart({ players: v })}
            options={[
              { value: 2, label: "2 players" },
              { value: 3, label: "3 players" },
              { value: 4, label: "4 players" },
            ]}
          />
          <Select
            label="Your colour"
            value={setup.color}
            onChange={(v) => restart({ color: Number(v) })}
            options={COLORS.map((c) => ({ value: c.seat, label: `Play ${c.name}` }))}
          />
          <Select
            label="Bot difficulty"
            value={setup.difficulty}
            onChange={(v) => restart({ difficulty: v })}
            options={[
              { value: "easy", label: "Easy bots" },
              { value: "medium", label: "Medium bots" },
              { value: "hard", label: "Hard bots" },
            ]}
          />
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Bot className="h-3.5 w-3.5" /> {game.players.length - 1} bot{game.players.length > 2 ? "s" : ""}
          </span>
        </Toolbar>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_168px]">
          <LudoBoard game={game} moves={moves} onToken={onToken} />

          <div className="flex flex-col gap-3">
            <div className="rounded-md border border-white/[0.08] bg-white/[0.03] p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Die</p>
              <div className="mt-2 flex items-center gap-3">
                <Die value={game.dice ?? lastDie ?? 0} />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold leading-snug text-foreground">{statusText}</p>
                  {thinking && <Loader2 className="mt-1 h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                  {game.sixes > 0 && (
                    <p className="mt-1 text-[10px] font-semibold text-primary">{game.sixes}× six in a row</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={doRoll}
                disabled={!humanTurn || game.dice !== null || game.winner != null}
                className="focusable mt-3 h-10 w-full rounded-sm bg-primary text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {game.dice !== null ? "Choose a token" : "Roll dice"}
              </button>
            </div>

            <div className="rounded-md border border-white/[0.08] bg-white/[0.02] p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Players</p>
              <ul className="mt-2 space-y-1.5">
                {game.players.map((p, i) => (
                  <li
                    key={p.color.key}
                    className={cn(
                      "flex items-center gap-2 rounded-sm px-1.5 py-1 text-[11px]",
                      i === game.turn && game.winner == null && "bg-white/[0.06]"
                    )}
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color.hex }} />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {p.color.name}
                      <span className="text-muted-foreground">{p.isBot ? " · bot" : " · you"}</span>
                    </span>
                    <span className="tabular-nums text-muted-foreground">{finishedCount(p)}/4</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-h-0 flex-1 rounded-md border border-white/[0.08] bg-white/[0.02] p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Feed</p>
              <ul className="mt-2 space-y-1 text-[10.5px] leading-snug text-muted-foreground">
                {game.log.slice(0, 4).map((line, i) => (
                  <li key={`${line}-${i}`} className={i === 0 ? "text-foreground/90" : ""}>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {game.winner != null && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[rgba(255,209,102,0.3)] bg-[rgba(255,209,102,0.08)] px-3 py-2">
            <p className="text-sm font-semibold">
              {game.players[game.winner].color.name} brought all four tokens home.
            </p>
            <button
              type="button"
              onClick={() => restart()}
              className="text-xs font-bold text-primary hover:underline"
            >
              Play again
            </button>
          </div>
        )}

        <p className="mt-2 text-[10px] text-muted-foreground/70">
          {game.players[humanIndex]?.color.name} is yours. Safe squares are starred and cannot be captured.
        </p>
      </Panel>
    </div>
  );
}