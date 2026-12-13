import { useEffect, useRef, useState } from "react";
import { Lightbulb, RotateCcw, SkipForward } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { WORDS, normalize, scramble } from "@/lib/games/words";
import { sfx } from "@/lib/sound";
import { cn } from "@/lib/utils";

const ROUNDS = 10;
const START_TIME = 90;

function buildRounds() {
  const pool = WORDS.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, ROUNDS).map((entry) => ({ ...entry, mixed: scramble(entry.w) }));
}

export default function WordScrambleGame() {
  const report = useReport();
  const [rounds, setRounds] = useState(buildRounds);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(START_TIME);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [over, setOver] = useState(false);
  const scoreRef = useRef(0);
  const timers = useRef([]);

  const current = rounds[index];

  const addScore = (n) => {
    scoreRef.current = Math.max(0, scoreRef.current + n);
    setScore(scoreRef.current);
  };

  const finish = (won = false) => {
    setOver(true);
    report(scoreRef.current);
    if (won) sfx.win();
    else sfx.lose();
  };

  useEffect(() => {
    if (over) return undefined;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [over]);

  useEffect(() => {
    if (timeLeft === 0 && !over) finish(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, over]);

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  const advance = () => {
    if (index + 1 >= rounds.length) {
      finish(true);
      return;
    }
    setIndex((i) => i + 1);
    setGuess("");
    setShowHint(false);
    setFeedback(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (over || !current) return;
    if (normalize(guess) === current.w) {
      addScore(showHint ? 7 : 10);
      setFeedback("correct");
      sfx.eat();
      const t = setTimeout(advance, 650);
      timers.current.push(t);
    } else {
      setFeedback("wrong");
      sfx.bump();
      const t = setTimeout(() => setFeedback(null), 700);
      timers.current.push(t);
    }
  };

  const hint = () => {
    if (showHint || over) return;
    setShowHint(true);
    addScore(-2);
    sfx.flip();
  };

  const skip = () => {
    if (over) return;
    advance();
    sfx.click();
  };

  const reset = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    setRounds(buildRounds());
    setIndex(0);
    setGuess("");
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(START_TIME);
    setShowHint(false);
    setFeedback(null);
    setOver(false);
  };

  const pct = (timeLeft / START_TIME) * 100;

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[540px] p-4">
        <Hud
          items={[
            { label: "Round", value: `${Math.min(index + 1, ROUNDS)}/${ROUNDS}` },
            { label: "Score", value: score },
            { label: "Time", value: `${timeLeft}s` },
          ]}
        >
          <MiniBtn onClick={reset} label="Restart word scramble">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="mb-4 h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="relative rounded-md border border-white/[0.08] bg-white/[0.02] p-5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Unscramble</p>
          <p className="mt-3 font-display text-[clamp(1.6rem,7vw,2.5rem)] font-bold tracking-[0.16em] text-foreground">
            {current ? current.mixed : ""}
          </p>
          <p className="mt-2 min-h-[18px] text-xs text-muted-foreground">
            {showHint ? `Hint: ${current?.h}` : `${current?.w.length} letters`}
          </p>

          <form onSubmit={submit} className="mt-4 flex gap-2">
            <input
              value={guess}
              onChange={(e) => setGuess(e.target.value.toUpperCase())}
              placeholder="Type the word"
              aria-label="Your answer"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className={cn(
                "h-11 min-w-0 flex-1 rounded-sm border bg-white/[0.05] px-3 text-center text-sm font-bold tracking-[0.14em] outline-none transition-colors",
                feedback === "wrong"
                  ? "border-red-400/70"
                  : feedback === "correct"
                  ? "border-emerald-400/70"
                  : "border-white/15 focus:border-primary"
              )}
            />
            <button
              type="submit"
              className="focusable h-11 shrink-0 rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Check
            </button>
          </form>

          <div className="mt-3 flex items-center justify-center gap-2">
            <MiniBtn onClick={hint} label="Show hint" disabled={showHint || over}>
              <Lightbulb className="h-3.5 w-3.5" /> Hint
            </MiniBtn>
            <MiniBtn onClick={skip} label="Skip word" disabled={over}>
              <SkipForward className="h-3.5 w-3.5" /> Skip
            </MiniBtn>
          </div>

          {feedback === "correct" && <p className="mt-3 text-xs font-semibold text-emerald-300">Correct — next word.</p>}
          {feedback === "wrong" && <p className="mt-3 text-xs font-semibold text-red-300">Not quite. Try again.</p>}

          <Overlay
            show={over}
            title="Round finished"
            subtitle={`You scored ${score} across ${Math.min(index + 1, ROUNDS)} word${index === 0 ? "" : "s"}.`}
            actionLabel="Play again"
            onAction={reset}
          />
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          10 words, 90 seconds. Hints cost 2 points. Skip moves on without a score.
        </p>
      </Panel>
    </div>
  );
}