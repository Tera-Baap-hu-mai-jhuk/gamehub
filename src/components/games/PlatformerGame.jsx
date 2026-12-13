import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 640;
const H = 360;
const LEVEL_W = 1900;
const PW = 22;
const PH = 28;

const PLATFORMS = [
  { x: -20, y: 300, w: 470, h: 80 },
  { x: 470, y: 272, w: 150, h: 16 },
  { x: 680, y: 236, w: 140, h: 16 },
  { x: 860, y: 300, w: 250, h: 80 },
  { x: 1150, y: 248, w: 140, h: 16 },
  { x: 1330, y: 300, w: 560, h: 80 },
  { x: 1560, y: 224, w: 130, h: 16 },
];

const COINS = [
  { x: 180, y: 262 },
  { x: 250, y: 262 },
  { x: 520, y: 236 },
  { x: 720, y: 200 },
  { x: 900, y: 262 },
  { x: 980, y: 262 },
  { x: 1190, y: 212 },
  { x: 1420, y: 262 },
  { x: 1600, y: 188 },
  { x: 1670, y: 262 },
];

const SPIKES = [
  { x: 320, y: 288, w: 64 },
  { x: 950, y: 288, w: 68 },
  { x: 1400, y: 288, w: 56 },
];

const CHECKPOINTS = [
  { x: 60, y: 250 },
  { x: 890, y: 250 },
];

function freshGame() {
  return {
    player: { x: 60, y: 250, vx: 0, vy: 0, onGround: false, face: 1 },
    camera: 0,
    collected: new Set(),
    score: 0,
    deaths: 0,
    time: 0,
    started: false,
    won: false,
    hudTimer: 0,
  };
}

export default function PlatformerGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const keys = useRef({ left: false, right: false, jump: false });
  const [hud, setHud] = useState({ score: 0, coins: 0, deaths: 0, time: 0, started: false, won: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({
      score: g.score,
      coins: g.collected.size,
      deaths: g.deaths,
      time: g.time,
      started: g.started,
      won: g.won,
    });
  };

  const start = () => {
    if (game.current.won) game.current = freshGame();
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
      if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(k)) e.preventDefault();
      if (k === "ArrowLeft" || k === "a" || k === "A") keys.current.left = true;
      if (k === "ArrowRight" || k === "d" || k === "D") keys.current.right = true;
      if (k === "ArrowUp" || k === "w" || k === "W" || k === " ") keys.current.jump = true;
    },
    true
  );

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;
    const p = g.player;

    if (g.started && !g.won && !paused) {
      g.time += dt;
      const accel = 1500;
      const maxSpeed = 240;
      if (keys.current.left) {
        p.vx -= accel * dt;
        p.face = -1;
      }
      if (keys.current.right) {
        p.vx += accel * dt;
        p.face = 1;
      }
      if (!keys.current.left && !keys.current.right) p.vx *= Math.pow(0.001, dt);
      p.vx = Math.max(-maxSpeed, Math.min(maxSpeed, p.vx));

      if (keys.current.jump && p.onGround) {
        p.vy = -545;
        p.onGround = false;
        sfx.click();
      }
      keys.current.jump = false;

      p.vy += 1500 * dt;
      p.vy = Math.min(900, p.vy);

      // horizontal move + resolve
      p.x += p.vx * dt;
      p.x = Math.max(0, Math.min(LEVEL_W - PW, p.x));
      for (const pl of PLATFORMS) {
        if (p.x + PW > pl.x && p.x < pl.x + pl.w && p.y + PH > pl.y && p.y < pl.y + pl.h) {
          if (p.vx > 0) p.x = pl.x - PW;
          else if (p.vx < 0) p.x = pl.x + pl.w;
          p.vx = 0;
        }
      }

      // vertical move + resolve
      p.y += p.vy * dt;
      p.onGround = false;
      for (const pl of PLATFORMS) {
        if (p.x + PW > pl.x && p.x < pl.x + pl.w && p.y + PH > pl.y && p.y < pl.y + pl.h) {
          if (p.vy > 0) {
            p.y = pl.y - PH;
            p.vy = 0;
            p.onGround = true;
          } else if (p.vy < 0) {
            p.y = pl.y + pl.h;
            p.vy = 0;
          }
        }
      }

      // coins
      COINS.forEach((c, i) => {
        if (g.collected.has(i)) return;
        if (Math.hypot(c.x - (p.x + PW / 2), c.y - (p.y + PH / 2)) < 18) {
          g.collected.add(i);
          g.score += 10;
          sfx.eat();
          sync();
        }
      });

      // spikes
      for (const s of SPIKES) {
        if (p.x + PW > s.x && p.x < s.x + s.w && p.y + PH > s.y) {
          const cp = [...CHECKPOINTS].reverse().find((c) => c.x <= p.x) || CHECKPOINTS[0];
          p.x = cp.x;
          p.y = cp.y;
          p.vx = 0;
          p.vy = 0;
          g.deaths += 1;
          sfx.lose();
          sync();
        }
      }

      // fall out of the world
      if (p.y > H + 80) {
        const cp = [...CHECKPOINTS].reverse().find((c) => c.x <= p.x) || CHECKPOINTS[0];
        p.x = cp.x;
        p.y = cp.y;
        p.vx = 0;
        p.vy = 0;
        g.deaths += 1;
        sfx.lose();
        sync();
      }

      if (p.x + PW >= 1750 && p.y < 320) {
        g.won = true;
        const final = g.score + Math.max(0, 300 - Math.round(g.time * 6));
        g.score = final;
        report(final);
        sfx.win();
        sync();
      }

      g.camera = Math.max(0, Math.min(LEVEL_W - W, p.x - W * 0.36));
      g.hudTimer += dt;
      if (g.hudTimer > 0.2) {
        g.hudTimer = 0;
        sync();
      }
    }

    // draw
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#15243A");
    sky.addColorStop(0.7, "#1D3350");
    sky.addColorStop(1, "#213B2C");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(520 - g.camera * 0.1, 80, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#16281F";
    for (let i = 0; i < 8; i++) {
      const bx = i * 320 - (g.camera * 0.35) % 320;
      ctx.beginPath();
      ctx.moveTo(bx - 140, 320);
      ctx.quadraticCurveTo(bx, 150, bx + 160, 320);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(-g.camera, 0);

    for (const pl of PLATFORMS) {
      ctx.fillStyle = "#3B2B1E";
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = "#4F8A4A";
      ctx.fillRect(pl.x, pl.y, pl.w, 8);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(pl.x, pl.y, pl.w, 3);
    }

    for (const s of SPIKES) {
      for (let i = 0; i < 4; i++) {
        const sx = s.x + i * 16;
        ctx.fillStyle = "#E0E6F0";
        ctx.beginPath();
        ctx.moveTo(sx, s.y + 12);
        ctx.lineTo(sx + 8, s.y - 4);
        ctx.lineTo(sx + 16, s.y + 12);
        ctx.closePath();
        ctx.fill();
      }
    }

    COINS.forEach((c, i) => {
      if (g.collected.has(i)) return;
      const bob = Math.sin(g.time * 3 + i) * 3;
      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.arc(c.x, c.y + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,80,10,0.6)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // goal flag
    ctx.fillStyle = "#FFF7E6";
    ctx.fillRect(1752, 214, 4, 86);
    ctx.fillStyle = "#3DDC97";
    ctx.beginPath();
    ctx.moveTo(1756, 216);
    ctx.lineTo(1800, 230);
    ctx.lineTo(1756, 244);
    ctx.closePath();
    ctx.fill();

    // player
    const px = p.x;
    const py = p.y;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(px + PW / 2, py + PH + 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFD166";
    ctx.fillRect(px, py + 8, PW, PH - 8);
    ctx.fillStyle = "#FFE9B0";
    ctx.fillRect(px + 3, py, PW - 6, 12);
    ctx.fillStyle = "#2A2110";
    ctx.fillRect(px + (p.face > 0 ? 12 : 6), py + 4, 3, 3);
    ctx.fillStyle = "#7C5CFF";
    ctx.fillRect(px + 3, py + PH - 6, 6, 6);
    ctx.fillRect(px + PW - 9, py + PH - 6, 6, 6);

    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`Coins ${g.collected.size}/${COINS.length}`, 14, 24);
  }, true);

  const press = (dir, on) => {
    keys.current[dir] = on;
  };

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[760px] p-4">
        <Hud
          items={[
            { label: "Score", value: hud.score },
            { label: "Coins", value: `${hud.coins}/${COINS.length}` },
            { label: "Falls", value: hud.deaths },
            { label: "Time", value: `${hud.time.toFixed(1)}s` },
          ]}
        >
          <MiniBtn onClick={reset} label="Restart level">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative overflow-hidden rounded-sm border border-white/10">
          <canvas ref={canvasRef} className="block w-full" style={{ aspectRatio: `${W} / ${H}` }} aria-label="Platform dash level" />
          <Overlay
            show={!hud.started}
            title="Platform Dash"
            subtitle="Run right, jump the gaps, grab the coins, and reach the green flag. Spikes and falls send you back to the last checkpoint."
            actionLabel="Start running"
            onAction={start}
          />
          <Overlay
            show={hud.won}
            title="Level complete"
            subtitle={`${hud.coins} coins collected, ${hud.deaths} fall${hud.deaths === 1 ? "" : "s"}, ${hud.time.toFixed(1)}s.`}
            actionLabel="Run again"
            onAction={start}
          />
          <Overlay show={paused} title="Paused" actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <div className="mt-3 flex items-center justify-center gap-2">
          {[
            { label: "◀", dir: "left", aria: "Run left" },
            { label: "▶", dir: "right", aria: "Run right" },
            { label: "Jump", dir: "jump", aria: "Jump" },
          ].map((b) => (
            <button
              key={b.dir}
              type="button"
              aria-label={b.aria}
              onPointerDown={() => press(b.dir, true)}
              onPointerUp={() => press(b.dir, false)}
              onPointerLeave={() => press(b.dir, false)}
              onPointerCancel={() => press(b.dir, false)}
              className="focusable h-11 min-w-[64px] select-none rounded-sm border border-white/15 bg-white/[0.05] px-4 text-sm font-bold text-foreground active:bg-primary active:text-primary-foreground"
            >
              {b.label}
            </button>
          ))}
          <MiniBtn onClick={() => setPaused((v) => !v)} label="Pause">
            {paused ? "Resume" : "Pause"}
          </MiniBtn>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">← → to run · Space / ↑ to jump</p>
      </Panel>
    </div>
  );
}