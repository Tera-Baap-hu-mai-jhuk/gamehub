import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Dpad, Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 420;
const H = 520;

function freshGame() {
  const stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.4 + 0.4,
    v: 10 + Math.random() * 40,
  }));
  return {
    ship: { x: W / 2, y: H - 70 },
    rocks: [],
    stars,
    time: 0,
    spawn: 0,
    over: false,
    started: false,
    hudTimer: 0,
  };
}

export default function SpaceDodgerGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const keys = useRef({ up: false, down: false, left: false, right: false });
  const drag = useRef(null);
  const [hud, setHud] = useState({ time: 0, score: 0, started: false, over: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({ time: g.time, score: Math.floor(g.time * 10), started: g.started, over: g.over });
  };

  const start = () => {
    const g = game.current;
    if (g.over) {
      game.current = freshGame();
    }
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
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) e.preventDefault();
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
      g.time += dt;
      const speed = 270;
      if (keys.current.left) g.ship.x -= speed * dt;
      if (keys.current.right) g.ship.x += speed * dt;
      if (keys.current.up) g.ship.y -= speed * dt;
      if (keys.current.down) g.ship.y += speed * dt;
      g.ship.x = Math.max(18, Math.min(W - 18, g.ship.x));
      g.ship.y = Math.max(40, Math.min(H - 24, g.ship.y));

      g.spawn -= dt;
      if (g.spawn <= 0) {
        g.spawn = Math.max(0.34, 0.95 - g.time * 0.012);
        const r = 9 + Math.random() * 13;
        g.rocks.push({
          x: r + Math.random() * (W - r * 2),
          y: -r * 2,
          r,
          vy: 95 + g.time * 4.5 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 50,
          spin: (Math.random() - 0.5) * 2,
          rot: Math.random() * Math.PI * 2,
          seed: Math.random() * 10,
        });
      }

      for (const rock of g.rocks) {
        rock.y += rock.vy * dt;
        rock.x += rock.vx * dt;
        rock.rot += rock.spin * dt;
        if (rock.x < rock.r) {
          rock.x = rock.r;
          rock.vx = Math.abs(rock.vx);
        }
        if (rock.x > W - rock.r) {
          rock.x = W - rock.r;
          rock.vx = -Math.abs(rock.vx);
        }
        const dx = rock.x - g.ship.x;
        const dy = rock.y - (g.ship.y + 4);
        if (Math.hypot(dx, dy) < rock.r + 12) {
          g.over = true;
          sfx.lose();
          report(Math.floor(g.time * 10));
          sync();
        }
      }
      g.rocks = g.rocks.filter((r) => r.y < H + r.r * 2);

      g.hudTimer += dt;
      if (g.hudTimer > 0.15) {
        g.hudTimer = 0;
        sync();
      }
    }

    // draw
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0B0A1C");
    bg.addColorStop(1, "#0A0F18");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (const s of g.stars) {
      s.y += s.v * dt * (g.started && !g.over ? 1 : 0.25);
      if (s.y > H) s.y = 0;
      ctx.fillStyle = `rgba(255,255,255,${0.15 + s.r * 0.2})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const rock of g.rocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = rock.r * (0.82 + Math.sin(i * 2.3 + rock.seed) * 0.18);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "#4A4560";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // ship
    ctx.save();
    ctx.translate(g.ship.x, g.ship.y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, "rgba(139,124,255,0.35)");
    glow.addColorStop(1, "rgba(139,124,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fillStyle = "#B7AAFF";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fillStyle = "#FFF7E6";
    ctx.fill();
    ctx.fillStyle = "#FFB020";
    ctx.beginPath();
    ctx.moveTo(-3, 12);
    ctx.lineTo(3, 12);
    ctx.lineTo(0, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`${g.time.toFixed(1)}s`, 16, 24);
  }, true);

  const onDir = (dir) => {
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const d = map[dir];
    const g = game.current;
    if (!g.started) g.started = true;
    g.ship.x = Math.max(18, Math.min(W - 18, g.ship.x + d.x * 26));
    g.ship.y = Math.max(40, Math.min(H - 24, g.ship.y + d.y * 26));
    sync();
  };

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[500px] p-4">
        <Hud
          items={[
            { label: "Time", value: `${hud.time.toFixed(1)}s` },
            { label: "Score", value: hud.score },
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
            aria-label="Space dodger playfield"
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
              g.ship.x = Math.max(18, Math.min(W - 18, ((e.clientX - rect.left) / rect.width) * W + drag.current.dx));
              g.ship.y = Math.max(40, Math.min(H - 24, ((e.clientY - rect.top) / rect.height) * H + drag.current.dy));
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
            title="Space Dodger"
            subtitle="Fly with the arrow keys, WASD or drag. The field gets busier every second — survive as long as you can."
            actionLabel="Launch"
            onAction={start}
          />
          <Overlay
            show={hud.over}
            title="Ship down"
            subtitle={`You survived ${hud.time.toFixed(1)} seconds for ${hud.score} points.`}
            actionLabel="Fly again"
            onAction={start}
          />
          <Overlay show={paused && !hud.over} title="Paused" actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <Dpad onDir={onDir} className="mt-4" />
      </Panel>
    </div>
  );
}