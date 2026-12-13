export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function emptyBoard() {
  return new Array(9).fill(null);
}

export function winnerOf(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line: [a, b, c] };
    }
  }
  if (board.every(Boolean)) return { player: "draw", line: [] };
  return null;
}

function minimax(board, player, me) {
  const w = winnerOf(board);
  if (w) {
    if (w.player === "draw") return { score: 0 };
    return { score: w.player === me ? 10 : -10 };
  }
  const other = player === "X" ? "O" : "X";
  let best = null;
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = player;
    const { score } = minimax(board, other, me);
    board[i] = null;
    if (!best || (player === me ? score > best.score : score < best.score)) best = { score, move: i };
  }
  return best;
}

export function chooseMove(board, player, level = "hard", rng = Math.random) {
  const free = board.map((v, i) => (v ? null : i)).filter((v) => v !== null);
  if (!free.length) return null;
  if (level === "easy" && rng() < 0.45) return free[Math.floor(rng() * free.length)];
  const result = minimax(board.slice(), player, player);
  return result.move;
}

export function botChoose(board, level, rng) {
  return chooseMove(board, "O", level, rng);
}