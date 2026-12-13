export const ROWS = 20;
export const COLS = 10;

export const PIECES = [
  { key: "I", color: "#4CC9F0", shape: [[1, 1, 1, 1]] },
  { key: "O", color: "#FFD166", shape: [[1, 1], [1, 1]] },
  { key: "T", color: "#C9A7FF", shape: [[0, 1, 0], [1, 1, 1]] },
  { key: "S", color: "#3DDC97", shape: [[0, 1, 1], [1, 1, 0]] },
  { key: "Z", color: "#FF6B6B", shape: [[1, 1, 0], [0, 1, 1]] },
  { key: "J", color: "#5AA9FF", shape: [[1, 0, 0], [1, 1, 1]] },
  { key: "L", color: "#FF9E5E", shape: [[0, 0, 1], [1, 1, 1]] },
];

export function rotateCW(shape) {
  const h = shape.length;
  const w = shape[0].length;
  const out = Array.from({ length: w }, () => new Array(h).fill(0));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) out[c][h - 1 - r] = shape[r][c];
  }
  return out;
}

export function emptyGrid() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
}

export function randomPiece(rng = Math.random) {
  return PIECES[Math.floor(rng() * PIECES.length)];
}

export function collides(grid, shape, x, y) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const gx = x + c;
      const gy = y + r;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && grid[gy][gx]) return true;
    }
  }
  return false;
}

export function merge(grid, shape, color, x, y) {
  const next = grid.map((row) => row.slice());
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const gy = y + r;
      const gx = x + c;
      if (gy >= 0) next[gy][gx] = color;
    }
  }
  return next;
}

export function clearLines(grid) {
  const kept = grid.filter((row) => row.some((v) => !v));
  const cleared = ROWS - kept.length;
  const fresh = Array.from({ length: cleared }, () => new Array(COLS).fill(null));
  return { grid: [...fresh, ...kept], cleared };
}

export function spawn(piece) {
  return { ...piece, shape: piece.shape.map((r) => r.slice()), x: 3, y: 0 };
}

export function newState(rng = Math.random) {
  return {
    grid: emptyGrid(),
    piece: spawn(randomPiece(rng)),
    next: randomPiece(rng),
    score: 0,
    lines: 0,
    level: 1,
    over: false,
    paused: false,
    started: false,
  };
}

export function lockPiece(g) {
  const merged = merge(g.grid, g.piece.shape, g.piece.color, g.piece.x, g.piece.y);
  const { grid, cleared } = clearLines(merged);
  const lines = g.lines + cleared;
  const level = 1 + Math.floor(lines / 10);
  const score = g.score + [0, 100, 300, 500, 800][cleared] * g.level;
  const nextPiece = spawn(g.next);
  const over = collides(grid, nextPiece.shape, nextPiece.x, nextPiece.y);
  return {
    ...g,
    grid,
    piece: nextPiece,
    next: randomPiece(),
    score,
    lines,
    level,
    over,
    started: true,
  };
}