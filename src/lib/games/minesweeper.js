export const LEVELS = {
  easy: { rows: 9, cols: 9, mines: 10, label: "Easy" },
  medium: { rows: 12, cols: 12, mines: 22, label: "Medium" },
  hard: { rows: 14, cols: 14, mines: 40, label: "Hard" },
};

export function createGame(level = "easy") {
  const conf = LEVELS[level] || LEVELS.easy;
  const cells = Array.from({ length: conf.rows * conf.cols }, () => ({
    mine: false,
    revealed: false,
    flagged: false,
    count: 0,
  }));
  return {
    ...conf,
    level,
    cells,
    started: false,
    over: false,
    won: false,
    exploded: -1,
  };
}

function neighbors(index, rows, cols) {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
    }
  }
  return out;
}

function placeMines(game, safeIndex, rng) {
  const { rows, cols, mines } = game;
  const banned = new Set([safeIndex, ...neighbors(safeIndex, rows, cols)]);
  const candidates = [];
  for (let i = 0; i < rows * cols; i++) if (!banned.has(i)) candidates.push(i);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const cells = game.cells.map((c) => ({ ...c }));
  candidates.slice(0, mines).forEach((i) => {
    cells[i].mine = true;
  });
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].mine) continue;
    cells[i].count = neighbors(i, rows, cols).filter((n) => cells[n].mine).length;
  }
  return { ...game, cells, started: true };
}

export function reveal(game, index, rng = Math.random) {
  if (game.over) return game;
  let g = game.started ? { ...game, cells: game.cells.map((c) => ({ ...c })) } : placeMines(game, index, rng);
  const cell = g.cells[index];
  if (!cell || cell.flagged || cell.revealed) return g;

  if (cell.mine) {
    g.cells[index].revealed = true;
    g.over = true;
    g.exploded = index;
    g.cells = g.cells.map((c) => (c.mine ? { ...c, revealed: true } : c));
    return g;
  }

  const stack = [index];
  while (stack.length) {
    const i = stack.pop();
    const cur = g.cells[i];
    if (cur.revealed || cur.flagged) continue;
    cur.revealed = true;
    if (cur.count === 0) {
      for (const n of neighbors(i, g.rows, g.cols)) {
        if (!g.cells[n].revealed && !g.cells[n].mine && !g.cells[n].flagged) stack.push(n);
      }
    }
  }

  const safeLeft = g.cells.some((c) => !c.mine && !c.revealed);
  if (!safeLeft) {
    g.won = true;
    g.over = true;
    g.cells = g.cells.map((c) => (c.mine ? { ...c, flagged: true } : c));
  }
  return g;
}

export function toggleFlag(game, index) {
  if (game.over || !game.cells[index] || game.cells[index].revealed) return game;
  const cells = game.cells.map((c, i) => (i === index ? { ...c, flagged: !c.flagged } : c));
  return { ...game, cells };
}

export function minesRemaining(game) {
  return game.mines - game.cells.filter((c) => c.flagged).length;
}