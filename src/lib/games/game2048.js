export const SIZE = 4;

export function emptyGrid() {
  return Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
}

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function addRandom(grid, rng = Math.random) {
  const empty = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!grid[r][c]) empty.push([r, c]);
  if (!empty.length) return grid;
  const [r, c] = empty[Math.floor(rng() * empty.length)];
  const next = cloneGrid(grid);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function slideLine(line) {
  const vals = line.filter((v) => v);
  const out = [];
  let gained = 0;
  for (let i = 0; i < vals.length; i++) {
    if (i < vals.length - 1 && vals[i] === vals[i + 1]) {
      const merged = vals[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(vals[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { line: out, gained };
}

const same = (a, b) => a.every((row, r) => row.every((v, c) => v === b[r][c]));

export function move(grid, dir, rng = Math.random) {
  const next = emptyGrid();
  let gained = 0;

  if (dir === "left" || dir === "right") {
    for (let r = 0; r < SIZE; r++) {
      const line = grid[r].slice();
      const oriented = dir === "left" ? line : line.slice().reverse();
      const res = slideLine(oriented);
      gained += res.gained;
      const final = dir === "left" ? res.line : res.line.slice().reverse();
      next[r] = final;
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      const line = grid.map((row) => row[c]);
      const oriented = dir === "up" ? line : line.slice().reverse();
      const res = slideLine(oriented);
      gained += res.gained;
      const final = dir === "up" ? res.line : res.line.slice().reverse();
      for (let r = 0; r < SIZE; r++) next[r][c] = final[r];
    }
  }

  const moved = !same(grid, next);
  if (!moved) return { grid, gained: 0, moved: false };
  return { grid: addRandom(next, rng), gained, moved: true };
}

export function canMove(grid) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!grid[r][c]) return true;
      if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export function maxTile(grid) {
  return grid.reduce((m, row) => Math.max(m, ...row), 0);
}

export function newGame(rng = Math.random) {
  let grid = emptyGrid();
  grid = addRandom(grid, rng);
  grid = addRandom(grid, rng);
  return grid;
}