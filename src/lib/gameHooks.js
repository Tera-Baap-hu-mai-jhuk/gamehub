import { useEffect, useRef } from "react";

// One cleaned-up animation loop: cancels on pause/unmount, clamps dt so tab switches can't teleport.
export function useRafLoop(callback, active = true) {
  const ref = useRef(callback);
  ref.current = callback;
  useEffect(() => {
    if (!active) return undefined;
    let raf = 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      ref.current(dt);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

function isTyping(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

// Keyboard controls scoped to the active game; never steals keys from text fields.
export function useGameKeys(handler, active = true, keys = []) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (isTyping(e.target)) return;
      if (keys.length && !keys.includes(e.key)) return;
      ref.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, keys.join("|")]);
}

// Pointer swipes for grid puzzles (2048, snake-style boards).
export function useSwipe(ref, onSwipe, active = true) {
  const handler = useRef(onSwipe);
  handler.current = onSwipe;
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return undefined;
    let sx = 0;
    let sy = 0;
    let tracking = false;
    const down = (e) => {
      const p = e.touches ? e.touches[0] : e;
      sx = p.clientX;
      sy = p.clientY;
      tracking = true;
    };
    const up = (e) => {
      if (!tracking) return;
      tracking = false;
      const p = e.changedTouches ? e.changedTouches[0] : e;
      const dx = p.clientX - sx;
      const dy = p.clientY - sy;
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      handler.current(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
    };
  }, [active]);
}

export function prepareCanvas(canvas, width, height) {
  if (!canvas) return null;
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}