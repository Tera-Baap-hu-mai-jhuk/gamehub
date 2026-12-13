// Tiny generated sound effects — no audio files, no network. Respects the local sound preference.
import { getPrefs } from "@/lib/storage";

let ctx = null;

function context() {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function tone(freq, duration = 0.08, type = "sine", volume = 0.05, delay = 0) {
  if (!getPrefs().sound) return;
  const ac = context();
  if (!ac) return;
  try {
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // audio is optional
  }
}

export const sfx = {
  click: () => tone(520, 0.05, "triangle", 0.035),
  move: () => tone(300, 0.08, "sine", 0.05),
  capture: () => {
    tone(220, 0.09, "square", 0.035);
    tone(160, 0.12, "square", 0.03, 0.06);
  },
  dice: () => tone(700, 0.05, "square", 0.03),
  flip: () => tone(440, 0.06, "triangle", 0.035),
  eat: () => tone(760, 0.06, "sine", 0.045),
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.05, i * 0.1));
  },
  lose: () => {
    [330, 262, 196].forEach((f, i) => tone(f, 0.2, "sine", 0.05, i * 0.12));
  },
  bump: () => tone(140, 0.06, "square", 0.03),
};