import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 420;
const H = 560;

function freshGame() {
  return {
    ship: { x: W / 2, y: H - 70 },
    bullets: [],
    enemies: [],
    stars: Array.from({ length: 55 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.3 + 0.4,
      v: 12 + Math.random() * 50,
    })),
    lives: 3,
    score: 0,
    spawn: 1.2,
    fire: 0,
    invuln: 0,
    started: false,
    over: false,
  };
}

export default function StarBlasterGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const keys = useRef({ up: false, down: false, left: false, right: false });
  const drag = useRef(null);
  const [hud, setHud] = useState({ score: 0, lives: 3, started: false, over: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({ score: g.score, lives: g.lives, started: g.started, over: g.over });
  };

  const start = () => {
    if (game.current.over) game.current = freshGame();
    game.current.started = true;
    sync();
  };

  const reset = () => {
    game.current = freshGame();
    setPaused(false);
    sync();
  };

  useGameKeys(
    (e) => {
      const k = e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) e.preventDefault();
      if (k === "ArrowUp" || k === "w" || k === "W") keys.current.up = true;
      if (k === "ArrowDown" || k === "s" || k === "S") keys.current.down = true;
      if (k === "ArrowLeft" || k === "a" || k === "A") keys.current.left = true;
      if (k === "ArrowRight" || k === "d" || k === "D") keys.current.right = true;
      if (k === "p" || k === "P") setPaused((p) => !p);
    },
    true
  );

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;

    if (g.started && !g.over && !paused) {
      const speed = 300;
      if (keys.current.left) g.ship.x -= speed * dt;
      if (keys.current.right) g.ship.x += speed * dt;
      if (keys.current.up) g.ship.y -= speed * dt;
      if (keys.current.down) g.ship.y += speed * dt;
      g.ship.x = Math.max(20, Math.min(W - 20, g.ship.x));
      g.ship.y = Math.max(60, Math.min(H - 24, g.ship.y));

      g.fire -= dt;
      if (g.fire <= 0) {
        g.fire = 0.22;
        g.bullets.push({ x: g.ship.x, y: g.ship.y - 18, vy: -430 });
      }

      g.spawn -= dt;
      if (g.spawn <= 0) {
        g.spawn = Math.max(0.42, 1.15 - g.score * 0.0006);
        const fromLeft = Math.random() < 0.5;
        g.enemies.push({
          x: 40 + Math.random() * (W - 80),
          y: -24,
          r: 12 + Math.random() * 4,
          vy: 62 + Math.random() * 40 + g.score * 0.004,
          phase: Math.random() * Math.PI * 2,
          drift: (fromLeft ? 1 : -1) * (18 + Math.random() * 26),
        });
      }

      for (const b of g.bullets) b.y += b.vy * dt;
      g.bullets = g.bullets.filter((b) => b.y > -20);

      for (const e of g.enemies) {
        e.phase += dt * 2;
        e.y += e.vy * dt;
        e.x += Math.sin(e.phase) * e.drift * dt;
        e.x = Math.max(e.r, Math.min(W - e.r, e.x));
      }

      for (const b of g.bullets) {
        for (const e of g.enemies) {
          if (e.dead) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 5) {
            e.dead = true;
            b.dead = true;
            g.score += 50;
            sfx.bump();
          }
        }
      }
      g.bullets = g.bullets.filter((b) => !b.dead);
      g.enemies = g.enemies.filter((e) => !e.dead && e.y < H + 40);

      if (g.invuln > 0) g.invuln -= dt;
      for (const e of g.enemies) {
        if (g.invuln > 0) break;
        if (Math.hypot(e.x - g.ship.x, e.y - g.ship.y) < e.r + 13) {
          e.dead = true;
          g.lives -= 1;
          g.invuln = 1.4;
          sfx.lose();
          if (g.lives <= 0) {
            g.over = true;
            report(g.score);
          }
          sync();
        }
      }
      g.enemies = g.enemies.filter((e) => !e.dead);
    }

    // draw
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#071019");
    bg.addColorStop(0.6, "#081420");
    bg.addColorStop(1, "#0A0F18");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (const s of g.stars) {
      s.y += s.v * dt;
      if (s.y > H) s.y = 0;
      ctx.fillStyle = `rgba(180,230,255,${0.12 + s.r * 0.22})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of g.bullets) {
      ctx.fillStyle = "#7CE7FF";
      ctx.fillRect(b.x - 1.5, b.y - 12, 3, 12);
      ctx.fillStyle = "rgba(124,231,255,0.25)";
      ctx.fillRect(b.x - 3, b.y - 16, 6, 16);
    }

    for (const e of g.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.strokeStyle = "#FF6B8B";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,107,139,0.25)";
      ctx.fill();
      ctx.fillStyle = "#FF6B8B";
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (g.invuln <= 0 || Math.floor(g.invuln * 12) % 2 === 0) {
      ctx.save();
      ctx.translate(g.ship.x, g.ship.y);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      glow.addColorStop(0, "rgba(76,201,240,0.4)");
      glow.addColorStop(1, "rgba(76,201,240,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(12, 12);
      ctx.lineTo(0, 6);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fillStyle = "#9BE8FF";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(4, 5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fillStyle = "#04121B";
      ctx.fill();
      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.moveTo(-2.5, 12);
      ctx.lineTo(2.5, 12);
      ctx.lineTo(0, 19);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`Score ${g.score}`, 16, 24);
  }, true);

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[500px] p-4">
        <Hud
          items={[
            { label: "Score", value: hud.score },
            { label: "Lives", value: hud.lives },
          ]}
        >
          <MiniBtn onClick={() => setPaused((p) => !p)} label={paused ? "Resume" : "Pause"}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </MiniBtn>
          <MiniBtn onClick={reset} label="Restart">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative mx-auto overflow-hidden rounded-sm border border-white/10">
          <canvas
            ref={canvasRef}
            className="block w-full touch-none"
            style={{ aspectRatio: `${W} / ${H}` }}
            aria-label="Star blaster playfield"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              drag.current = {
                dx: game.current.ship.x - ((e.clientX - rect.left) / rect.width) * W,
                dy: game.current.ship.y - ((e.clientY - rect.top) / rect.height) * H,
              };
              game.current.started = true;
              sync();
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const g = game.current;
              g.ship.x = Math.max(20, Math.min(W - 20, ((e.clientX - rect.left) / rect.width) * W + drag.current.dx));
              g.ship.y = Math.max(60, Math.min(H - 24, ((e.clientY - rect.top) / rect.height) * H + drag.current.dy));
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerLeave={() => {
              drag.current = null;
            }}
          />
          <Overlay
            show={!hud.started}
            title="Star Blaster"
            subtitle="Fly with arrows, WASD or drag. Your ship fires on its own — dodge the rings and clear them out."
            actionLabel="Start mission"
            onAction={start}
          />
          <Overlay
            show={hud.over}
            title="Mission over"
            subtitle={`You scored ${hud.score} before the third hit.`}
            actionLabel="Fly again"
            onAction={start}
          />
          <Overlay show={paused && !hud.over} title="Paused" actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Arrow keys / WASD / drag to fly · Auto-fire · P to pause
        </p>
      </Panel>
    </div>
  );
}