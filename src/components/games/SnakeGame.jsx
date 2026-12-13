import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Dpad, Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const COLS = 20;
const ROWS = 20;
const CELL = 20;
const W = COLS * CELL;
const H = ROWS * CELL;
const START_INTERVAL = 0.145;
const MIN_INTERVAL = 0.07;

function freshGame() {
  return {
    snake: [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 14, y: 10 },
    acc: 0,
    interval: START_INTERVAL,
    score: 0,
    alive: true,
    started: false,
  };
}

export default function SnakeGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const [hud, setHud] = useState({ score: 0, length: 3, alive: true, started: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({ score: g.score, length: g.snake.length, alive: g.alive, started: g.started });
  };

  const spawnFood = () => {
    const g = game.current;
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!g.snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
      }
    }
    if (free.length) g.food = free[Math.floor(Math.random() * free.length)];
  };

  const die = () => {
    const g = game.current;
    g.alive = false;
    sfx.lose();
    report(g.score);
    sync();
  };

  const step = () => {
    const g = game.current;
    if (!g.started || !g.alive) return;
    if (g.queue.length) {
      const next = g.queue.shift();
      if (next.x !== -g.dir.x || next.y !== -g.dir.y) g.dir = next;
    }
    const head = g.snake[0];
    const nx = head.x + g.dir.x;
    const ny = head.y + g.dir.y;

    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
      die();
      return;
    }
    if (g.snake.some((s, i) => i < g.snake.length - 1 && s.x === nx && s.y === ny)) {
      die();
      return;
    }

    g.snake.unshift({ x: nx, y: ny });
    if (nx === g.food.x && ny === g.food.y) {
      g.score += 10;
      g.interval = Math.max(MIN_INTERVAL, START_INTERVAL - g.score * 0.0009);
      sfx.eat();
      spawnFood();
    } else {
      g.snake.pop();
    }
    sync();
  };

  const turn = (dir) => {
    const g = game.current;
    if (!g.alive) return;
    if (!g.started) g.started = true;
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const next = map[dir];
    if (!next) return;
    const last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
    if (next.x === -last.x && next.y === -last.y) return;
    if (next.x === last.x && next.y === last.y) return;
    g.queue.push(next);
    sync();
  };

  useGameKeys(
    (e) => {
      const key = e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) e.preventDefault();
      if (key === "ArrowUp" || key === "w" || key === "W") turn("up");
      else if (key === "ArrowDown" || key === "s" || key === "S") turn("down");
      else if (key === "ArrowLeft" || key === "a" || key === "A") turn("left");
      else if (key === "ArrowRight" || key === "d" || key === "D") turn("right");
      else if (key === "p" || key === "P") setPaused((p) => !p);
    },
    true
  );

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;

    if (g.started && g.alive && !paused) {
      g.acc += dt;
      while (g.acc >= g.interval) {
        g.acc -= g.interval;
        step();
      }
    }

    ctx.fillStyle = "#080C14";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(W, i * CELL);
      ctx.stroke();
    }

    // food
    ctx.fillStyle = "#FF6B6B";
    ctx.beginPath();
    ctx.arc(g.food.x * CELL + CELL / 2, g.food.y * CELL + CELL / 2, CELL * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,107,107,0.18)";
    ctx.beginPath();
    ctx.arc(g.food.x * CELL + CELL / 2, g.food.y * CELL + CELL / 2, CELL * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // snake
    g.snake.forEach((seg, i) => {
      const t = i / Math.max(1, g.snake.length - 1);
      const x = seg.x * CELL + 1.5;
      const y = seg.y * CELL + 1.5;
      const size = CELL - 3;
      ctx.fillStyle = i === 0 ? "#5FF0B4" : `rgba(61, 220, 151, ${0.92 - t * 0.45})`;
      const r = i === 0 ? 5 : 4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, size, size, r);
      else ctx.rect(x, y, size, size);
      ctx.fill();
    });

    const head = g.snake[0];
    if (head) {
      const cx = head.x * CELL + CELL / 2;
      const cy = head.y * CELL + CELL / 2;
      ctx.fillStyle = "#07130E";
      const off = 3.4;
      if (g.dir.x !== 0) {
        ctx.beginPath();
        ctx.arc(cx + g.dir.x * 2, cy - off, 1.7, 0, Math.PI * 2);
        ctx.arc(cx + g.dir.x * 2, cy + off, 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx - off, cy + g.dir.y * 2, 1.7, 0, Math.PI * 2);
        ctx.arc(cx + off, cy + g.dir.y * 2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, true);

  const reset = () => {
    game.current = freshGame();
    setPaused(false);
    sync();
  };

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[520px] p-4">
        <Hud
          items={[
            { label: "Score", value: hud.score },
            { label: "Length", value: hud.length },
          ]}
        >
          <MiniBtn onClick={() => setPaused((p) => !p)} label={paused ? "Resume" : "Pause"}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </MiniBtn>
          <MiniBtn onClick={reset} label="Restart snake">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative mx-auto w-full max-w-[440px] overflow-hidden rounded-sm border border-white/10">
          <canvas ref={canvasRef} className="block w-full" style={{ aspectRatio: "1 / 1" }} aria-label="Snake game board" />
          <Overlay
            show={!hud.started}
            title="Snake"
            subtitle="Eat the red dots, grow longer, and never touch a wall or your own tail. Arrow keys, WASD or the pad below."
            actionLabel="Start"
            onAction={() => {
              game.current.started = true;
              sync();
            }}
          />
          <Overlay
            show={hud.started && !hud.alive}
            title="Game over"
            subtitle={`You scored ${hud.score} with a length of ${hud.length}.`}
            actionLabel="Play again"
            onAction={reset}
          />
          <Overlay show={hud.started && hud.alive && paused} title="Paused" subtitle="The snake is waiting." actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <Dpad onDir={turn} className="mt-4" />
        <p className="mt-3 text-center text-[11px] text-muted-foreground">Arrow keys / WASD · P to pause</p>
      </Panel>
    </div>
  );
}