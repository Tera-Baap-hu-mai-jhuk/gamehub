import { useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Panel from "@/components/games/Panel";
import { Hud, MiniBtn, Overlay } from "@/components/games/ArcadeUI";
import { useReport } from "@/components/games/GameShell";
import { prepareCanvas, useGameKeys, useRafLoop } from "@/lib/gameHooks";
import { sfx } from "@/lib/sound";

const W = 420;
const H = 560;
const ROAD_L = 66;
const ROAD_R = W - 66;
const CAR_W = 26;
const CAR_H = 44;
const FINISH = 2000;

function freshGame() {
  return {
    car: { x: W / 2 },
    speed: 0.42,
    distance: 0,
    time: 0,
    traffic: [],
    spawn: 1.1,
    over: false,
    won: false,
    started: false,
    hudTimer: 0,
  };
}

export default function RacingGame() {
  const report = useReport();
  const canvasRef = useRef(null);
  const game = useRef(freshGame());
  const keys = useRef({ left: false, right: false, up: false, down: false });
  const [hud, setHud] = useState({ distance: 0, time: 0, speed: 0, started: false, over: false, won: false });
  const [paused, setPaused] = useState(false);

  const sync = () => {
    const g = game.current;
    setHud({
      distance: Math.floor(g.distance),
      time: g.time,
      speed: Math.round(g.speed * 140),
      started: g.started,
      over: g.over,
      won: g.won,
    });
  };

  const start = () => {
    if (game.current.over || game.current.won) game.current = freshGame();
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

  const press = (dir, on) => {
    keys.current[dir] = on;
  };

  useRafLoop((dt) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = prepareCanvas(canvas, W, H);
    const g = game.current;

    if (g.started && !g.over && !g.won && !paused) {
      g.time += dt;
      if (keys.current.up) g.speed += 0.42 * dt;
      else if (keys.current.down) g.speed -= 0.5 * dt;
      else g.speed += (0.5 - g.speed) * 0.6 * dt;
      g.speed = Math.max(0.16, Math.min(1, g.speed));

      if (keys.current.left) g.car.x -= (240 + g.speed * 90) * dt;
      if (keys.current.right) g.car.x += (240 + g.speed * 90) * dt;
      g.car.x = Math.max(ROAD_L + CAR_W / 2 + 4, Math.min(ROAD_R - CAR_W / 2 - 4, g.car.x));

      g.distance += g.speed * 300 * dt;

      g.spawn -= dt;
      if (g.spawn <= 0) {
        g.spawn = 0.95 + Math.random() * 0.7;
        const lanes = 4;
        const lane = Math.floor(Math.random() * lanes);
        const laneW = (ROAD_R - ROAD_L) / lanes;
        g.traffic.push({
          x: ROAD_L + laneW * lane + laneW / 2,
          y: -CAR_H - 10,
          speed: 0.18 + Math.random() * 0.28,
          color: ["#5AA9FF", "#3DDC97", "#FFD166", "#C9A7FF"][Math.floor(Math.random() * 4)],
        });
      }

      const carY = H - 96;
      for (const t of g.traffic) {
        t.y += (g.speed - t.speed) * 300 * dt;
      }
      g.traffic = g.traffic.filter((t) => t.y < H + 80 && t.y > -160);

      for (const t of g.traffic) {
        if (
          Math.abs(t.x - g.car.x) < CAR_W - 4 &&
          Math.abs(t.y - carY) < CAR_H - 6
        ) {
          g.over = true;
          sfx.lose();
          break;
        }
      }

      if (g.distance >= FINISH) {
        g.won = true;
        const score = Math.max(0, Math.round(FINISH - g.time * 20));
        report(score);
        sfx.win();
      }

      g.hudTimer += dt;
      if (g.hudTimer > 0.12) {
        g.hudTimer = 0;
        sync();
      }
    }

    // draw
    ctx.fillStyle = "#14261A";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#1B2A3A";
    ctx.fillRect(ROAD_L - 6, 0, ROAD_R - ROAD_L + 12, H);
    ctx.fillStyle = "#1E2E40";
    ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);

    // lane markings scroll with distance
    const scroll = (g.distance * 2.4) % 64;
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    for (let lane = 1; lane < 4; lane++) {
      const x = ROAD_L + ((ROAD_R - ROAD_L) / 4) * lane;
      for (let y = -64 + scroll; y < H; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 34);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ROAD_L, 0);
    ctx.lineTo(ROAD_L, H);
    ctx.moveTo(ROAD_R, 0);
    ctx.lineTo(ROAD_R, H);
    ctx.stroke();

    // finish line ahead
    const remaining = Math.max(0, FINISH - g.distance);
    if (remaining < 220) {
      const y = (remaining / 220) * H;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#FFF7E6" : "#161C28";
        ctx.fillRect(ROAD_L + i * ((ROAD_R - ROAD_L) / 8), y, (ROAD_R - ROAD_L) / 8, 14);
      }
    }

    for (const t of g.traffic) {
      ctx.fillStyle = t.color;
      ctx.fillRect(t.x - CAR_W / 2, t.y, CAR_W, CAR_H);
      ctx.fillStyle = "rgba(10,15,24,0.55)";
      ctx.fillRect(t.x - CAR_W / 2 + 4, t.y + 8, CAR_W - 8, 12);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(t.x - CAR_W / 2 + 3, t.y + 2, CAR_W - 6, 3);
    }

    const carY = H - 96;
    ctx.fillStyle = "#FF4D5E";
    ctx.fillRect(g.car.x - CAR_W / 2, carY, CAR_W, CAR_H);
    ctx.fillStyle = "#0B0F18";
    ctx.fillRect(g.car.x - CAR_W / 2 + 4, carY + 8, CAR_W - 8, 13);
    ctx.fillRect(g.car.x - CAR_W / 2 + 4, carY + 27, CAR_W - 8, 9);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(g.car.x - CAR_W / 2 + 3, carY + 2, CAR_W - 6, 3);
    ctx.fillStyle = "#FFD166";
    ctx.fillRect(g.car.x - CAR_W / 2 + 2, carY + CAR_H - 4, 6, 3);
    ctx.fillRect(g.car.x + CAR_W / 2 - 8, carY + CAR_H - 4, 6, 3);

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`${Math.floor(g.distance)} m / ${FINISH} m`, 14, 24);
  }, true);

  return (
    <div className="space-y-4">
      <Panel className="mx-auto max-w-[500px] p-4">
        <Hud
          items={[
            { label: "Distance", value: `${hud.distance}m` },
            { label: "Time", value: `${hud.time.toFixed(1)}s` },
            { label: "Speed", value: `${hud.speed}` },
          ]}
        >
          <MiniBtn onClick={() => setPaused((p) => !p)} label={paused ? "Resume" : "Pause"}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </MiniBtn>
          <MiniBtn onClick={reset} label="Restart race">
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </MiniBtn>
        </Hud>

        <div className="relative mx-auto overflow-hidden rounded-sm border border-white/10">
          <canvas
            ref={canvasRef}
            className="block w-full touch-none"
            style={{ aspectRatio: `${W} / ${H}` }}
            aria-label="Racing sprint road"
          />
          <Overlay
            show={!hud.started}
            title="Racing Sprint"
            subtitle={`Reach the ${FINISH} m line without hitting traffic. Faster finishes score higher.`}
            actionLabel="Start engine"
            onAction={start}
          />
          <Overlay
            show={hud.over}
            title="Crashed"
            subtitle={`You made it ${hud.distance} m in ${hud.time.toFixed(1)} seconds.`}
            actionLabel="Try again"
            onAction={start}
          />
          <Overlay
            show={hud.won}
            title="Finish line"
            subtitle={`${FINISH} m in ${hud.time.toFixed(1)} seconds.`}
            actionLabel="Race again"
            onAction={start}
          />
          <Overlay show={paused && !hud.over && !hud.won} title="Paused" actionLabel="Resume" onAction={() => setPaused(false)} />
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {[
            { label: "◀", dir: "left", aria: "Steer left" },
            { label: "▲", dir: "up", aria: "Accelerate" },
            { label: "▼", dir: "down", aria: "Brake" },
            { label: "▶", dir: "right", aria: "Steer right" },
          ].map((b) => (
            <button
              key={b.dir}
              type="button"
              aria-label={b.aria}
              onPointerDown={() => press(b.dir, true)}
              onPointerUp={() => press(b.dir, false)}
              onPointerLeave={() => press(b.dir, false)}
              onPointerCancel={() => press(b.dir, false)}
              className="focusable h-11 select-none rounded-sm border border-white/15 bg-white/[0.05] text-sm font-bold text-foreground active:bg-primary active:text-primary-foreground"
            >
              {b.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">Arrow keys / WASD · P to pause</p>
      </Panel>
    </div>
  );
}