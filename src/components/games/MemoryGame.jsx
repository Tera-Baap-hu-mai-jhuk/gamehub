import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const SYMBOLS = ["◆", "★", "●", "▲", "■", "✦", "✚", "☾", "❖", "⚑", "✿", "⚡"];

function buildDeck() {
  const cards = [...SYMBOLS, ...SYMBOLS].map((sym, id) => ({ id, sym, flipped: false, matched: false }));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function MemoryGame() {
  const report = useReport();
  const [deck, setDeck] = useState(buildDeck);
  const [first, setFirst] = useState(null);
  const [lock, setLock] = useState(false);
  const [turns, setTurns] = useState(0);
  const [time, setTime] = useState(0);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef([]);

  useEffect(() => {
    if (!started || done) return undefined;
    const id = setInterval(() => setTime((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [started, done]);

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  useEffect(() => {
    if (!started || done) return;
    if (deck.every((c) => c.matched)) {
      setDone(true);
      report(turns);
      sfx.win();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck]);

  const flip = (index) => {
    if (lock || done) return;
    const card = deck[index];
    if (!card || card.flipped || card.matched) return;
    if (!started) setStarted(true);
    sfx.flip();
    const next = deck.map((c, i) => (i === index ? { ...c, flipped: true } : c));
    setDeck(next);

    if (first == null) {
      setFirst(index);
      return;
    }
    setLock(true);
    setTurns((t) => t + 1);
    const a = next[first];
    const b = next[index];
    if (a.sym === b.sym) {
      const t = setTimeout(() => {
        setDeck((d) => d.map((c) => (c.sym === a.sym ? { ...c, matched: true, flipped: true } : c)));
        setFirst(null);
        setLock(false);
      }, 380);
      timers.current.push(t);
    } else {
      const t = setTimeout(() => {
        setDeck((d) => d.map((c, i) => (i === first || i === index ? { ...c, flipped: false } : c)));
        setFirst(null);
        setLock(false);
      }, 760);
      timers.current.push(t);
    }
  };

  const reset = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    setDeck(buildDeck());
    setFirst(null);
    setLock(false);
    setTurns(0);
    setTime(0);
    setStarted(false);
    setDone(false);
  };

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[560px] p-4">
        <Hud
          items={[
            { label: "Turns", value: turns },
            { label: "Pairs", value: `${deck.filter((c) => c.matched).length / 2}/12` },
            { label: "Time", value: fmt(time) },
          ]}
        >
          <MiniBtn onClick={reset} label="Restart memory match">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative">
          <div className="mx-auto grid max-w-[430px] grid-cols-4 gap-2">
            {deck.map((card, i) => (
              <button
                key={card.id}
                type="button"
                onClick={() => flip(i)}
                aria-label={card.matched || card.flipped ? `Card showing ${card.sym}` : "Hidden card"}
                className={cn(
                  "focusable relative aspect-[3/4] rounded-sm border transition-all duration-300",
                  card.flipped || card.matched
                    ? "border-white/20 bg-[#F4ECDD]"
                    : "border-white/10 bg-[#1B2334] hover:border-white/25 hover:bg-[#222C41]",
                  card.matched && "opacity-70"
                )}
              >
                {card.flipped || card.matched ? (
                  <span
                    className="absolute inset-0 grid place-items-center text-[clamp(20px,5vw,30px)]"
                    style={{ color: card.matched ? "#8A6B2E" : "#2A2118" }}
                  >
                    {card.sym}
                  </span>
                ) : (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="h-2 w-2 rounded-full bg-white/25" />
                    <span className="absolute inset-2 rounded-sm border border-white/[0.06]" />
                  </span>
                )}
              </button>
            ))}
          </div>

          <Overlay
            show={done}
            title="All pairs found"
            subtitle={`${turns} turns and ${fmt(time)}. Fewer turns is better.`}
            actionLabel="Play again"
            onAction={reset}
          />
        </div>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Flip two cards at a time. Matching symbols stay face up.
        </p>
      </Panel>
    </div>
  );
}