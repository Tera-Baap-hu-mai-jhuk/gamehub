import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 480;
const H = 340;
const BALL_R = 7;
const CUP_R = 11;

const HOLES = [
  {
    par: 2,
    tee: { x: 70, y: 270 },
    cup: { x: 396, y: 74 },
    walls: [{ x: 176, y: 116, w: 16, h: 150 }],
  },
  {
    par: 3,
    tee: { x: 64, y: 62 },
    cup: { x: 410, y: 268 },
    walls: [
      { x: 140, y: 36, w: 160, h: 14 },
      { x: 258, y: 150, w: 16, h: 140 },
    ],
  },
  {
    par: 3,
    tee: { x: 240, y: 292 },
    cup: { x: 240, y: 58 },
    walls: [
      { x: 118, y: 138, w: 246, h: 14 },
      { x: 150, y: 214, w: 14, h: 74 },
      { x: 318, y: 196, w: 14, h: 96 },
    ],
  },
];

function holeState(index, strokes = 0) {
  const hole = HOLES[index];
  return {
    index,
    ball: { x: hole.tee.x, y: hole.tee.y, vx: 0, vy: 0 },
    strokes,
    sunk: false,
    complete: false,
    aiming: null,
  };
}

export default function MiniGolfGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(holeState(0));
  const totals = useRef([]);
  const [hud, setHud] = useState({ hole: 1, strokes: 0, total: 0, par: HOLES[0].par, complete: false });
  const [won, setWon] = useState(false);

  const sync = () => {
    const g = game.current;
    const total = totals.current.reduce((a, b) => a + b, 0) + g.strokes;
    setHud({ hole: g.index + 1, strokes: g.strokes, total, par: HOLES[g.index].par, complete: g.complete });
  };

  const nextHole = () => {
    const g = game.current;
    totals.current.push(g.strokes);
    if (g.index + 1 >= HOLES.length) {
      const total = totals.current.reduce((a, b) => a + b, 0);
      setWon(true);
      report(total);
      sfx.win();
      return;
    }
    game.current = holeState(g.index + 1);
    sync();
  };

  const resetAll = () => {
    totals.current = [];
    game.current = holeState(0);
    setWon(false);
    sync();
  };

  const shoot = (power, angle) => {
    const g = game.current;
    if (g.complete) return;
    g.ball.vx = Math.cos(angle) * power;
    g.ball.vy = Math.sin(angle) * power;
    g.strokes += 1;
    g.aiming = null;
    sfx.click();
    sync();
  };

  const pointerPos = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;
    const hole = HOLES[g.index];
    const ball = g.ball;

    if (!g.complete) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      const damping = Math.pow(0.986, dt * 60);
      ball.vx *= damping;
      ball.vy *= damping;
      if (Math.hypot(ball.vx, ball.vy) < 5) {
        ball.vx = 0;
        ball.vy = 0;
      }

      // outer walls
      if (ball.x < 18 + BALL_R) {
        ball.x = 18 + BALL_R;
        ball.vx = Math.abs(ball.vx) * 0.82;
      }
      if (ball.x > W - 18 - BALL_R) {
        ball.x = W - 18 - BALL_R;
        ball.vx = -Math.abs(ball.vx) * 0.82;
      }
      if (ball.y < 18 + BALL_R) {
        ball.y = 18 + BALL_R;
        ball.vy = Math.abs(ball.vy) * 0.82;
      }
      if (ball.y > H - 18 - BALL_R) {
        ball.y = H - 18 - BALL_R;
        ball.vy = -Math.abs(ball.vy) * 0.82;
      }

      for (const wall of hole.walls) {
        const nx = Math.max(wall.x, Math.min(ball.x, wall.x + wall.w));
        const ny = Math.max(wall.y, Math.min(ball.y, wall.y + wall.h));
        const dx = ball.x - nx;
        const dy = ball.y - ny;
        const dist = Math.hypot(dx, dy);
        if (dist < BALL_R) {
          const overlap = BALL_R - dist;
          const ux = dist ? dx / dist : 0;
          const uy = dist ? dy / dist : -1;
          ball.x += ux * overlap;
          ball.y += uy * overlap;
          const dot = ball.vx * ux + ball.vy * uy;
          ball.vx -= 1.7 * dot * ux;
          ball.vy -= 1.7 * dot * uy;
          ball.vx *= 0.86;
          ball.vy *= 0.86;
          sfx.bump();
        }
      }

      if (!g.sunk) {
        const dist = Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y);
        const speed = Math.hypot(ball.vx, ball.vy);
        if (dist < CUP_R && speed < 170) {
          g.sunk = true;
          g.complete = true;
          ball.vx = 0;
          ball.vy = 0;
          ball.x = hole.cup.x;
          ball.y = hole.cup.y;
          sfx.eat();
          sync();
        }
      }
    }

    // draw
    ctx.fillStyle = "#0C2118";
    ctx.fillRect(0, 0, W, H);
    const green = ctx.createLinearGradient(0, 0, W, H);
    green.addColorStop(0, "#2E7A4F");
    green.addColorStop(1, "#1D5636");
    ctx.fillStyle = green;
    ctx.fillRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(18, 40 + i * 34);
      ctx.lineTo(W - 18, 40 + i * 34);
      ctx.stroke();
    }

    for (const wall of hole.walls) {
      ctx.fillStyle = "#12241B";
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(wall.x, wall.y, wall.w, 3);
    }

    // cup + flag
    ctx.fillStyle = "#08120D";
    ctx.beginPath();
    ctx.arc(hole.cup.x, hole.cup.y, CUP_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF7E6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hole.cup.x, hole.cup.y - 4);
    ctx.lineTo(hole.cup.x, hole.cup.y - 34);
    ctx.stroke();
    ctx.fillStyle = "#FF6B6B";
    ctx.beginPath();
    ctx.moveTo(hole.cup.x, hole.cup.y - 34);
    ctx.lineTo(hole.cup.x + 18, hole.cup.y - 28);
    ctx.lineTo(hole.cup.x, hole.cup.y - 22);
    ctx.closePath();
    ctx.fill();

    // aim line
    if (g.aiming) {
      const dx = ball.x - g.aiming.x;
      const dy = ball.y - g.aiming.y;
      const dist = Math.min(170, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      ctx.strokeStyle = "rgba(255,209,102,0.85)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(ball.x + Math.cos(angle) * dist, ball.y + Math.sin(angle) * dist);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,209,102,0.9)";
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(angle) * dist, ball.y + Math.sin(angle) * dist, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#FFFDF6";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.arc(ball.x + 1.5, ball.y + 2, BALL_R * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`Hole ${g.index + 1} · par ${hole.par} · ${g.strokes} stroke${g.strokes === 1 ? "" : "s"}`, 26, 36);
  }, true);

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[620px] p-4">
        <Hud
          items={[
            { label: "Hole", value: `${hud.hole}/3` },
            { label: "Strokes", value: hud.strokes },
            { label: "Total", value: hud.total },
          ]}
        >
          <MiniBtn onClick={resetAll} label="Restart course">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative overflow-hidden rounded-sm border border-white/10">
          <canvas
            ref={canvasRef}
            className="block w-full cursor-grab touch-none active:cursor-grabbing"
            style={{ aspectRatio: `${W} / ${H}` }}
            aria-label="Mini golf course"
            onPointerDown={(e) => {
              if (game.current.complete) return;
              const p = pointerPos(e);
              game.current.aiming = p;
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!game.current.aiming) return;
              game.current.aiming = pointerPos(e);
            }}
            onPointerUp={() => {
              const g = game.current;
              if (!g.aiming) return;
              const dx = g.ball.x - g.aiming.x;
              const dy = g.ball.y - g.aiming.y;
              const dist = Math.hypot(dx, dy);
              g.aiming = null;
              if (dist < 12) return;
              const power = Math.min(560, dist * 3.1);
              shoot(power, Math.atan2(dy, dx));
            }}
            onPointerCancel={() => {
              game.current.aiming = null;
            }}
          />
          <Overlay
            show={hud.complete && !won}
            title={`Hole ${hud.hole} in ${hud.strokes}`}
            subtitle={`Par ${hud.par}. Total so far: ${hud.total} strokes.`}
            actionLabel={hud.hole === 3 ? "See final score" : "Next hole"}
            onAction={nextHole}
          />
          <Overlay
            show={won}
            title="Course complete"
            subtitle={`You finished three holes in ${hud.total} strokes.`}
            actionLabel="Play again"
            onAction={resetAll}
          />
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Drag back from the ball and release to putt. Longer drag = more power.
        </p>
      </Panel>
    </div>
  );
}