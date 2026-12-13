// Versioned, failure-tolerant local storage. Nothing here leaves the device.
const KEY = "gamehub.local.v1";

const DEFAULTS = {
  version: 1,
  prefs: { sound: true, motion: true },
  best: {},
  recent: [],
};

function fresh() {
  return { version: 1, prefs: { ...DEFAULTS.prefs }, best: {}, recent: [] };
}

function read() {
  if (typeof window === "undefined") return fresh();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fresh();
    return {
      version: 1,
      prefs: {
        sound: parsed.prefs?.sound !== false,
        motion: parsed.prefs?.motion !== false,
      },
      best: parsed.best && typeof parsed.best === "object" ? parsed.best : {},
      recent: Array.isArray(parsed.recent)
        ? parsed.recent.filter((x) => typeof x === "string").slice(0, 8)
        : [],
    };
  } catch {
    return fresh();
  }
}

function write(data) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage blocked: the games keep working, they just don't remember.
  }
}

export function getPrefs() {
  return read().prefs;
}

export function setPrefs(patch) {
  const data = read();
  data.prefs = { ...data.prefs, ...patch };
  write(data);
  return data.prefs;
}

export function getBest(id) {
  const value = read().best[id];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function getAllBest() {
  return read().best;
}

// scoreMode: "high" = bigger is better, "low" = smaller is better (strokes, turns, time)
export function recordScore(id, value, scoreMode = "high") {
  if (!Number.isFinite(value)) return null;
  const data = read();
  const prev = typeof data.best[id] === "number" ? data.best[id] : null;
  const better = prev === null || (scoreMode === "low" ? value < prev : value > prev);
  if (better) {
    data.best[id] = Math.round(value * 10) / 10;
    write(data);
    return data.best[id];
  }
  return prev;
}

export function addRecent(id) {
  const data = read();
  data.recent = [id, ...data.recent.filter((x) => x !== id)].slice(0, 8);
  write(data);
  return data.recent;
}

export function getRecent() {
  return read().recent;
}

export function clearLocalData() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}