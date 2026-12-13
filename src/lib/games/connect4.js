export const COLS = 7;
export const ROWS = 6;

export function emptyBoard() {
  return Array.from({ length: COLS }, () => []);
}

export function legalColumns(board) {
  const out = [];
  for (let c = 0; c < COLS; c++) if (board[c].length < ROWS) out.push(c);
  return out;
}

export function drop(board, col, disc) {
  if (col < 0 || col >= COLS || board[col].length >= ROWS) return null;
  const next = board.map((c) => c.slice());
  next[col].push(disc);
  return next;
}

export function cellAt(board, col, row) {
  return board[col] && board[col][row] ? board[col][row] : null;
}

export function winnerOf(board) {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < board[c].length; r++) {
      const disc = board[c][r];
      if (!disc) continue;
      for (const [dc, dr] of dirs) {
        const cells = [[c, r]];
        for (let k = 1; k < 4; k++) {
          const nc = c + dc * k;
          const nr = r + dr * k;
          if (cellAt(board, nc, nr) === disc) cells.push([nc, nr]);
          else break;
        }
        if (cells.length === 4) return { player: disc, cells };
      }
    }
  }
  if (legalColumns(board).length === 0) return { player: "draw", cells: [] };
  return null;
}

function windowScore(cells, me) {
  const mine = cells.filter((x) => x === me).length;
  const theirs = cells.filter((x) => x && x !== me).length;
  if (mine && theirs) return 0;
  if (mine === 4) return 100000;
  if (theirs === 4) return -100000;
  if (mine === 3) return 120;
  if (mine === 2) return 12;
  if (theirs === 3) return -160;
  if (theirs === 2) return -14;
  return 0;
}

export function evaluateBoard(board, me) {
  const other = me === "R" ? "Y" : "R";
  let score = 0;
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < board[c].length; r++) {
      if (board[c][r] === me) score += 6 - Math.abs(3 - c);
      else if (board[c][r] === other) score -= 6 - Math.abs(3 - c);
    }
  }
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const cells = [];
        for (let k = 0; k < 4; k++) {
          const nc = c + dc * k;
          const nr = r + dr * k;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) {
            cells.length = 0;
            break;
          }
          cells.push(cellAt(board, nc, nr));
        }
        if (cells.length === 4) score += windowScore(cells, me);
      }
    }
  }
  return score;
}

function search(board, depth, alpha, beta, me, turn) {
  const w = winnerOf(board);
  if (w) {
    if (w.player === "draw") return 0;
    return w.player === me ? 900000 - (10 - depth) * 1000 : -900000 + (10 - depth) * 1000;
  }
  if (depth === 0) return evaluateBoard(board, me);

  const other = turn === "R" ? "Y" : "R";
  const cols = legalColumns(board).sort((a, b) => Math.abs(3 - a) - Math.abs(3 - b));
  let best = turn === me ? -Infinity : Infinity;
  for (const col of cols) {
    const next = drop(board, col, turn);
    const value = search(next, depth - 1, alpha, beta, me, other);
    if (turn === me) {
      if (value > best) best = value;
      if (best > alpha) alpha = best;
    } else {
      if (value < best) best = value;
      if (best < beta) beta = best;
    }
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseBotMove(board, disc = "Y", level = "medium", rng = Math.random) {
  const cols = legalColumns(board);
  if (!cols.length) return null;

  // immediate win / block always wins over randomness
  for (const col of cols) {
    const w = winnerOf(drop(board, col, disc));
    if (w && w.player === disc) return col;
  }
  const other = disc === "R" ? "Y" : "R";
  for (const col of cols) {
    const w = winnerOf(drop(board, col, other));
    if (w && w.player === other) return col;
  }

  if (level === "easy") {
    const centre = cols.filter((c) => c === 3);
    if (centre.length && rng() < 0.6) return 3;
    return cols[Math.floor(rng() * cols.length)];
  }

  const depth = level === "hard" ? 5 : 3;
  let best = -Infinity;
  let bestCols = [];
  for (const col of cols) {
    const value = search(drop(board, col, disc), depth - 1, -Infinity, Infinity, disc, other);
    if (value > best) {
      best = value;
      bestCols = [col];
    } else if (value === best) bestCols.push(col);
  }
  return bestCols[Math.floor(rng() * bestCols.length)];
}