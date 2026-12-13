import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { tone } from "@/lib/sound";
import { cn } from "@/lib/utils";

const PADS = [
  { color: "#3DDC97", dim: "#1E6B4E", freq: 392, label: "Green pad" },
  { color: "#FFD166", dim: "#7A5E1E", freq: 523, label: "Yellow pad" },
  { color: "#FF6B6B", dim: "#7A2E2E", freq: 659, label: "Red pad" },
  { color: "#5AA9FF", dim: "#24537A", freq: 784, label: "Blue pad" },
];

export default function SimonGame() {
  const report = useReport();
  const [sequence, setSequence] = useState([]);
  const [active, setActive] = useState(null);
  const [showing, setShowing] = useState(false);
  const [inputIdx, setInputIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const timers = useRef([]);

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = (seq) => {
    clearTimers();
    setShowing(true);
    setInputIdx(0);
    seq.forEach((pad, i) => {
      const on = setTimeout(() => {
        setActive(pad);
        tone(PADS[pad].freq, 0.26, "sine", 0.05);
      }, i * 620);
      const off = setTimeout(() => setActive(null), i * 620 + 370);
      timers.current.push(on, off);
    });
    const end = setTimeout(() => setShowing(false), seq.length * 620 + 120);
    timers.current.push(end);
  };

  const start = () => {
    clearTimers();
    const seq = [Math.floor(Math.random() * 4)];
    setSequence(seq);
    setStarted(true);
    setOver(false);
    setInputIdx(0);
    playSequence(seq);
  };

  const press = (pad) => {
    if (!started || showing || over) return;
    setActive(pad);
    tone(PADS[pad].freq, 0.18, "triangle", 0.05);
    const off = setTimeout(() => setActive(null), 180);
    timers.current.push(off);

    if (pad !== sequence[inputIdx]) {
      setOver(true);
      setShowing(false);
      report(Math.max(0, sequence.length - 1));
      tone(180, 0.3, "sine", 0.05);
      return;
    }

    const nextIdx = inputIdx + 1;
    setInputIdx(nextIdx);

    if (nextIdx === sequence.length) {
      report(sequence.length);
      tone(880, 0.12, "triangle", 0.05);
      setShowing(true);
      const t = setTimeout(() => {
        const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
        setSequence(nextSeq);
        playSequence(nextSeq);
      }, 780);
      timers.current.push(t);
    }
  };

  const reset = () => {
    clearTimers();
    setSequence([]);
    setActive(null);
    setShowing(false);
    setInputIdx(0);
    setStarted(false);
    setOver(false);
  };

  const round = sequence.length;

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[480px] p-4">
        <Hud items={[{ label: "Round", value: round }]}>
          <MiniBtn onClick={reset} label="Restart simon sequence">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative mx-auto max-w-[340px]">
          <div className="grid grid-cols-2 gap-2">
            {PADS.map((pad, i) => {
              const isOn = active === i;
              return (
                <button
                  key={pad.label}
                  type="button"
                  onClick={() => press(i)}
                  aria-label={pad.label}
                  className={cn(
                    "focusable aspect-square rounded-md border transition-[background-color,box-shadow,transform] duration-150",
                    isOn ? "scale-[0.98] border-white/50" : "border-white/10"
                  )}
                  style={{
                    backgroundColor: isOn ? pad.color : pad.dim,
                    boxShadow: isOn ? `0 0 34px ${pad.color}66, inset 0 0 0 2px rgba(255,255,255,0.35)` : "inset 0 0 0 1px rgba(255,255,255,0.06)",
                  }}
                />
              );
            })}
          </div>

          <Overlay
            show={!started}
            title="Simon Sequence"
            subtitle="Watch the pads light up, then repeat the pattern. Every round adds one more step."
            actionLabel="Start"
            onAction={start}
          />
          <Overlay
            show={over}
            title="Wrong pad"
            subtitle={`You completed ${Math.max(0, round - 1)} round${round - 1 === 1 ? "" : "s"}.`}
            actionLabel="Try again"
            onAction={start}
          />
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          {showing ? "Watch the sequence…" : started && !over ? "Your turn — repeat it." : "Press start to begin."}
        </p>
        <p className="mt-1 text-center text-[10px] text-muted-foreground/70">
          Each pad has its own tone. Sound can be muted in the header.
        </p>
      </Panel>
    </div>
  );
}