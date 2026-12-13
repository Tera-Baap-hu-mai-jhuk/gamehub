import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 480;
const H = 360;
const PADDLE_W = 78;
const PADDLE_H = 10;
const COLORS = ["#FF8A3D", "#FFD166", "#5AA9FF", "#3DDC97"];

function freshGame() {
  const bricks = [];
  const cols = 8;
  const rows = 4;
  const bw = 50;
  const bh = 14;
  const gap = 6;
  const offX = 20;
  const offY = 40;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      bricks.push({ x: offX + c * (bw + gap), y: offY + r * (bh + gap), w: bw, h: bh, alive: true, color: COLORS[r] });
    }
  }
  return {
    paddle: { x: W / 2 - PADDLE_W / 2 },
    ball: { x: W / 2, y: H - 62, vx: 0, vy: 0, r: 6 },
    bricks,
    lives: 3,
    score: 0,
    launched: false,
    over: false,
    won: false,
  };
}

export default function BreakoutGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const keys = useRef({ left: false, right: false });
  const [hud, setHud] = useState({ score: 0, lives: 3, left: 32, launched: false, over: false, won: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({
      score: g.score,
      lives: g.lives,
      left: g.bricks.filter((b) => b.alive).length,
      launched: g.launched,
      over: g.over,
      won: g.won,
    });
  };

  const resetBall = () => {
    const g = game.current;
    g.ball.x = g.paddle.x + PADDLE_W / 2;
    g.ball.y = H - 62;
    g.ball.vx = 0;
    g.ball.vy = 0;
    g.launched = false;
  };

  const launch = () => {
    const g = game.current;
    if (g.launched || g.over || g.won) return;
    g.launched = true;
    g.ball.vx = 150;
    g.ball.vy = -235;
    sfx.click();
    sync();
  };

  const reset = () => {
    game.current = freshGame();
    setPaused(false);
    sync();
  };

  useGameKeys(
    (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        keys.current.left = true;
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        keys.current.right = true;
      }
      if (e.key === " ") {
        e.preventDefault();
        launch();
      }
      if (e.key === "p" || e.key === "P") setPaused((p) => !p);
    },
    true
  );

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;

    if (!paused && !g.over && !g.won) {
      if (keys.current.left) g.paddle.x -= 360 * dt;
      if (keys.current.right) g.paddle.x += 360 * dt;
      g.paddle.x = Math.max(8, Math.min(W - PADDLE_W - 8, g.paddle.x));

      if (!g.launched) {
        g.ball.x = g.paddle.x + PADDLE_W / 2;
        g.ball.y = H - 62;
      } else {
        const prevY = g.ball.y;
        g.ball.x += g.ball.vx * dt;
        g.ball.y += g.ball.vy * dt;

        if (g.ball.x < g.ball.r) {
          g.ball.x = g.ball.r;
          g.ball.vx = Math.abs(g.ball.vx);
        }
        if (g.ball.x > W - g.ball.r) {
          g.ball.x = W - g.ball.r;
          g.ball.vx = -Math.abs(g.ball.vx);
        }
        if (g.ball.y < g.ball.r) {
          g.ball.y = g.ball.r;
          g.ball.vy = Math.abs(g.ball.vy);
        }

        if (
          g.ball.vy > 0 &&
          g.ball.y + g.ball.r >= H - 46 &&
          g.ball.y + g.ball.r <= H - 34 &&
          g.ball.x >= g.paddle.x &&
          g.ball.x <= g.paddle.x + PADDLE_W
        ) {
          g.ball.y = H - 46 - g.ball.r;
          const hit = (g.ball.x - (g.paddle.x + PADDLE_W / 2)) / (PADDLE_W / 2);
          g.ball.vx = Math.max(-320, Math.min(320, hit * 260));
          g.ball.vy = -Math.max(200, Math.abs(g.ball.vy) * 1.015);
          sfx.bump();
        }

        for (const b of g.bricks) {
          if (!b.alive) continue;
          if (
            g.ball.x + g.ball.r > b.x &&
            g.ball.x - g.ball.r < b.x + b.w &&
            g.ball.y + g.ball.r > b.y &&
            g.ball.y - g.ball.r < b.y + b.h
          ) {
            b.alive = false;
            g.score += 10;
            const wasAbove = prevY + g.ball.r <= b.y + 4;
            const wasBelow = prevY - g.ball.r >= b.y + b.h - 4;
            if (wasAbove || wasBelow) g.ball.vy *= -1;
            else g.ball.vx *= -1;
            sfx.bump();
            break;
          }
        }

        if (g.ball.y > H + 12) {
          g.lives -= 1;
          sfx.lose();
          if (g.lives <= 0) {
            g.over = true;
            report(g.score);
          } else {
            resetBall();
          }
          sync();
        }

        if (g.bricks.every((b) => !b.alive)) {
          g.won = true;
          const final = g.score + g.lives * 50;
          g.score = final;
          report(final);
          sfx.win();
          sync();
        }
      }
    }

    // draw
    ctx.fillStyle = "#080C14";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    for (const b of g.bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.92;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(b.x, b.y, b.w, 3);
    }

    ctx.fillStyle = "#FFF7E6";
    ctx.fillRect(g.paddle.x, H - 46, PADDLE_W, PADDLE_H);
    ctx.fillStyle = "rgba(255,247,230,0.18)";
    ctx.fillRect(g.paddle.x, H - 52, PADDLE_W, 4);

    ctx.fillStyle = "#FF8A3D";
    ctx.beginPath();
    ctx.arc(g.ball.x, g.ball.y, g.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,138,61,0.2)";
    ctx.beginPath();
    ctx.arc(g.ball.x - g.ball.vx * 0.02, g.ball.y - g.ball.vy * 0.02, g.ball.r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(`Lives ${"●".repeat(Math.max(0, g.lives))}`, 16, 22);
  }, true);

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[560px] p-4">
        <Hud
          items={[
            { label: "Score", value: hud.score },
            { label: "Lives", value: hud.lives },
            { label: "Bricks", value: hud.left },
          ]}
        >
          <MiniBtn onClick={() => setPaused((p) => !p)} label={paused ? "Resume" : "Pause"}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </MiniBtn>
          <MiniBtn onClick={reset} label="Restart breakout">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative overflow-hidden rounded-sm border border-white/10">
          <canvas
            ref={canvasRef}
            className="block w-full cursor-crosshair"
            style={{ aspectRatio: `${W} / ${H}` }}
            aria-label="Breakout playfield"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              game.current.paddle.x = Math.max(
                8,
                Math.min(W - PADDLE_W - 8, ((e.clientX - rect.left) / rect.width) * W - PADDLE_W / 2)
              );
              launch();
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              game.current.paddle.x = Math.max(
                8,
                Math.min(W - PADDLE_W - 8, ((e.clientX - rect.left) / rect.width) * W - PADDLE_W / 2)
              );
            }}
          />
          <Overlay
            show={!hud.launched && !hud.over && !hud.won}
            title="Breakout"
            subtitle="Move with the mouse, drag, or arrow keys. Launch the ball and clear every brick."
            actionLabel="Launch ball"
            onAction={launch}
          />
          <Overlay
            show={hud.over}
            title="Game over"
            subtitle={`You scored ${hud.score}. ${hud.left} brick${hud.left === 1 ? "" : "s"} left standing.`}
            actionLabel="Play again"
            onAction={reset}
          />
          <Overlay
            show={hud.won}
            title="Wall cleared"
            subtitle={`Final score ${hud.score}, including ${hud.lives} spare lives.`}
            actionLabel="Play again"
            onAction={reset}
          />
          <Overlay show={paused && !hud.over && !hud.won} title="Paused" actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Mouse / drag / ← → to move · Space to launch · P to pause
        </p>
      </Panel>
    </div>
  );
}