// Complete local chess rules engine (no remote services). Board: 64 cells, index 0 = a8, 63 = h1.
// Pieces are two-character strings: "wP", "bK", ...
export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const FILES = "abcdefgh";
export const PROMO = ["Q", "R", "B", "N"];

const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const ALL8 = [...DIAG, ...ORTHO];

const inBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const squareName = (i) => FILES[i % 8] + (8 - Math.floor(i / 8));
export function squareIndex(name) {
  return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
}

export function fromFen(fen) {
  const parts = String(fen).trim().split(/\s+/);
  const board = new Array(64).fill(null);
  let i = 0;
  for (const ch of parts[0]) {
    if (ch === "/") continue;
    if (/\d/.test(ch)) {
      i += Number(ch);
      continue;
    }
    const color = ch === ch.toUpperCase() ? "w" : "b";
    board[i++] = color + ch.toUpperCase();
  }
  const rights = { K: false, Q: false, k: false, q: false };
  if (parts[2] && parts[2] !== "-") for (const c of parts[2]) if (c in rights) rights[c] = true;
  return {
    board,
    turn: parts[1] === "b" ? "b" : "w",
    castling: rights,
    ep: parts[3] && parts[3] !== "-" ? squareIndex(parts[3]) : null,
    half: Number(parts[4]) || 0,
    full: Number(parts[5]) || 1,
  };
}

export function toFen(state) {
  let out = "";
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = state.board[r * 8 + c];
      if (!p) empty++;
      else {
        if (empty) {
          out += empty;
          empty = 0;
        }
        out += p[0] === "w" ? p[1] : p[1].toLowerCase();
      }
    }
    if (empty) out += empty;
    if (r < 7) out += "/";
  }
  const rights =
    (state.castling.K ? "K" : "") +
    (state.castling.Q ? "Q" : "") +
    (state.castling.k ? "k" : "") +
    (state.castling.q ? "q" : "");
  return [
    out,
    state.turn,
    rights || "-",
    state.ep == null ? "-" : squareName(state.ep),
    state.half,
    state.full,
  ].join(" ");
}

export function newGame() {
  return fromFen(START_FEN);
}

export function cloneState(s) {
  return {
    board: s.board.slice(),
    turn: s.turn,
    castling: { ...s.castling },
    ep: s.ep,
    half: s.half,
    full: s.full,
  };
}

export function positionKey(s) {
  return toFen(s).split(" ").slice(0, 4).join(" ");
}

export function findKing(board, color) {
  const k = color + "K";
  for (let i = 0; i < 64; i++) if (board[i] === k) return i;
  return -1;
}

export function isAttacked(board, sq, by) {
  if (sq < 0) return false;
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // pawns
  const pr = by === "w" ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    if (inBoard(pr, c + dc) && board[pr * 8 + c + dc] === by + "P") return true;
  }
  // knights
  for (const [dr, dc] of KNIGHT) {
    const rr = r + dr;
    const cc = c + dc;
    if (inBoard(rr, cc) && board[rr * 8 + cc] === by + "N") return true;
  }
  // king
  for (const [dr, dc] of ALL8) {
    const rr = r + dr;
    const cc = c + dc;
    if (inBoard(rr, cc) && board[rr * 8 + cc] === by + "K") return true;
  }
  // sliders
  const slide = (dirs, types) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (inBoard(rr, cc)) {
        const p = board[rr * 8 + cc];
        if (p) {
          if (p[0] === by && types.includes(p[1])) return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
    return false;
  };
  if (slide(ORTHO, ["R", "Q"])) return true;
  if (slide(DIAG, ["B", "Q"])) return true;
  return false;
}

export function inCheck(state, color = state.turn) {
  return isAttacked(state.board, findKing(state.board, color), color === "w" ? "b" : "w");
}

function addPawnMove(moves, from, to, promoteRow) {
  if (Math.floor(to / 8) === promoteRow) {
    for (const promo of PROMO) moves.push({ from, to, promo });
  } else {
    moves.push({ from, to });
  }
}

export function pseudoMoves(state, color = state.turn) {
  const moves = [];
  const board = state.board;
  const opp = color === "w" ? "b" : "w";

  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p[0] !== color) continue;
    const type = p[1];
    const r = Math.floor(i / 8);
    const c = i % 8;

    if (type === "P") {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;
      const promoRow = color === "w" ? 0 : 7;
      const oneR = r + dir;
      if (inBoard(oneR, c) && !board[oneR * 8 + c]) {
        addPawnMove(moves, i, oneR * 8 + c, promoRow);
        const twoR = r + 2 * dir;
        if (r === startRow && !board[twoR * 8 + c]) moves.push({ from: i, to: twoR * 8 + c });
      }
      for (const dc of [-1, 1]) {
        const rr = r + dir;
        const cc = c + dc;
        if (!inBoard(rr, cc)) continue;
        const j = rr * 8 + cc;
        const q = board[j];
        if (q && q[0] === opp) addPawnMove(moves, i, j, promoRow);
        else if (!q && state.ep === j) moves.push({ from: i, to: j, ep: true });
      }
      continue;
    }

    if (type === "N" || type === "K") {
      const dirs = type === "N" ? KNIGHT : ALL8;
      for (const [dr, dc] of dirs) {
        const rr = r + dr;
        const cc = c + dc;
        if (!inBoard(rr, cc)) continue;
        const j = rr * 8 + cc;
        const q = board[j];
        if (!q || q[0] === opp) moves.push({ from: i, to: j });
      }
      if (type === "K") {
        const homeRow = color === "w" ? 7 : 0;
        const e = homeRow * 8 + 4;
        if (i === e && !isAttacked(board, e, opp)) {
          const rookK = homeRow * 8 + 7;
          const rookQ = homeRow * 8 + 0;
          const rights = color === "w" ? { k: state.castling.K, q: state.castling.Q } : { k: state.castling.k, q: state.castling.q };
          if (
            rights.k &&
            board[rookK] === color + "R" &&
            !board[e + 1] &&
            !board[e + 2] &&
            !isAttacked(board, e + 1, opp) &&
            !isAttacked(board, e + 2, opp)
          ) {
            moves.push({ from: e, to: e + 2, castle: "K" });
          }
          if (
            rights.q &&
            board[rookQ] === color + "R" &&
            !board[e - 1] &&
            !board[e - 2] &&
            !board[e - 3] &&
            !isAttacked(board, e - 1, opp) &&
            !isAttacked(board, e - 2, opp)
          ) {
            moves.push({ from: e, to: e - 2, castle: "Q" });
          }
        }
      }
      continue;
    }

    const dirs = type === "B" ? DIAG : type === "R" ? ORTHO : ALL8;
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (inBoard(rr, cc)) {
        const j = rr * 8 + cc;
        const q = board[j];
        if (!q) moves.push({ from: i, to: j });
        else {
          if (q[0] === opp) moves.push({ from: i, to: j });
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
  }
  return moves;
}

export function applyMove(state, move) {
  const next = cloneState(state);
  const p = next.board[move.from];
  if (!p) return next;
  const color = p[0];
  const type = p[1];
  const captured = next.board[move.to];

  next.board[move.from] = null;
  if (move.ep) {
    const capSq = move.to + (color === "w" ? 8 : -8);
    next.board[capSq] = null;
  }
  next.board[move.to] = move.promo ? color + move.promo : p;

  if (move.castle) {
    const homeRow = color === "w" ? 7 : 0;
    if (move.castle === "K") {
      next.board[homeRow * 8 + 5] = color + "R";
      next.board[homeRow * 8 + 7] = null;
    } else {
      next.board[homeRow * 8 + 3] = color + "R";
      next.board[homeRow * 8 + 0] = null;
    }
  }

  if (type === "K") {
    if (color === "w") {
      next.castling.K = false;
      next.castling.Q = false;
    } else {
      next.castling.k = false;
      next.castling.q = false;
    }
  }
  if (type === "R") {
    if (move.from === 63) next.castling.K = false;
    if (move.from === 56) next.castling.Q = false;
    if (move.from === 7) next.castling.k = false;
    if (move.from === 0) next.castling.q = false;
  }
  if (move.to === 63) next.castling.K = false;
  if (move.to === 56) next.castling.Q = false;
  if (move.to === 7) next.castling.k = false;
  if (move.to === 0) next.castling.q = false;

  next.ep = null;
  if (type === "P" && Math.abs(move.to - move.from) === 16) {
    next.ep = (move.from + move.to) / 2;
  }

  if (type === "P" || captured || move.ep) next.half = 0;
  else next.half = state.half + 1;

  next.turn = state.turn === "w" ? "b" : "w";
  if (state.turn === "b") next.full = state.full + 1;
  return next;
}

export function legalMoves(state) {
  const color = state.turn;
  const out = [];
  for (const move of pseudoMoves(state, color)) {
    const next = applyMove(state, move);
    if (!isAttacked(next.board, findKing(next.board, color), color === "w" ? "b" : "w")) out.push(move);
  }
  return out;
}

export function insufficientMaterial(board) {
  const pieces = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p[1] === "K") continue;
    pieces.push({ type: p[1], sq: i });
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === "B" || pieces[0].type === "N")) return true;
  if (pieces.every((p) => p.type === "B")) {
    const colors = new Set(pieces.map((p) => (Math.floor(p.sq / 8) + (p.sq % 8)) % 2));
    return colors.size === 1;
  }
  return false;
}

export function status(state, repetitionCount = 0) {
  const moves = legalMoves(state);
  const check = inCheck(state);
  if (moves.length === 0) {
    return { over: true, result: check ? "checkmate" : "stalemate", check, moves };
  }
  if (insufficientMaterial(state.board)) {
    return { over: true, result: "draw", reason: "insufficient material", check, moves };
  }
  if (state.half >= 100) {
    return { over: true, result: "draw", reason: "50-move rule", check, moves };
  }
  if (repetitionCount >= 3) {
    return { over: true, result: "draw", reason: "threefold repetition", check, moves };
  }
  return { over: false, result: null, check, moves };
}

export function toSan(state, move, moves = legalMoves(state)) {
  const p = state.board[move.from];
  if (!p) return "";
  const type = p[1];
  let san = "";

  if (move.castle === "K") san = "O-O";
  else if (move.castle === "Q") san = "O-O-O";
  else {
    const isCapture = !!state.board[move.to] || !!move.ep;
    if (type === "P") {
      san = isCapture ? FILES[move.from % 8] + "x" : "";
    } else {
      san = type;
      const rivals = moves.filter(
        (m) => m.to === move.to && m.from !== move.from && state.board[m.from] && state.board[m.from][1] === type
      );
      if (rivals.length) {
        const sameFile = rivals.some((m) => m.from % 8 === move.from % 8);
        const sameRank = rivals.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
        if (!sameFile) san += FILES[move.from % 8];
        else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
        else san += squareName(move.from);
      }
      if (isCapture) san += "x";
    }
    san += squareName(move.to);
    if (move.promo) san += "=" + move.promo;
  }

  const next = applyMove(state, move);
  const st = status(next);
  if (st.over && st.result === "checkmate") san += "#";
  else if (st.check) san += "+";
  return san;
}

/* ---------------- local bot ---------------- */
const VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

function pieceBonus(type, sq, color) {
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  const adv = color === "w" ? 7 - r : r;
  const cd = Math.abs(3.5 - r) + Math.abs(3.5 - c);
  switch (type) {
    case "P":
      return adv * 6 + (c === 3 || c === 4 ? 6 : 0);
    case "N":
      return 24 - cd * 8;
    case "B":
      return 12 - cd * 4;
    case "R":
      return adv * 2;
    case "Q":
      return 6 - cd * 2;
    case "K":
      return (adv < 2 ? 12 : 0) - cd * 2;
    default:
      return 0;
  }
}

export function evaluate(state) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (!p) continue;
    const v = VALUE[p[1]] + pieceBonus(p[1], i, p[0]);
    score += p[0] === "w" ? v : -v;
  }
  return score;
}

function orderMoves(state, moves) {
  return moves
    .map((m) => {
      const victim = state.board[m.to];
      let s = victim ? VALUE[victim[1]] * 10 - VALUE[state.board[m.from][1]] : 0;
      if (m.promo) s += 800;
      if (m.castle) s += 60;
      return { m, s };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.m);
}

function negamax(state, depth, alpha, beta, budget) {
  budget.nodes++;
  const moves = legalMoves(state);
  if (moves.length === 0) {
    return inCheck(state) ? -99000 - depth * 10 : 0;
  }
  if (depth <= 0 || budget.nodes > budget.max) {
    return evaluate(state) * (state.turn === "w" ? 1 : -1);
  }
  let best = -Infinity;
  for (const m of orderMoves(state, moves)) {
    const val = -negamax(applyMove(state, m), depth - 1, -beta, -alpha, budget);
    if (val > best) best = val;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export function chooseBotMove(state, level = "medium", rng = Math.random) {
  const moves = legalMoves(state);
  if (!moves.length) return null;

  if (level === "easy") {
    const scored = moves.map((m) => {
      const victim = state.board[m.to];
      const gain = victim ? VALUE[victim[1]] : 0;
      return { m, s: gain + rng() * 120 };
    });
    scored.sort((a, b) => b.s - a.s);
    const pool = scored.slice(0, Math.max(2, Math.ceil(scored.length * 0.6)));
    return pool[Math.floor(rng() * pool.length)].m;
  }

  const depth = level === "hard" ? 3 : 2;
  const budget = { nodes: 0, max: level === "hard" ? 60000 : 20000 };
  let best = -Infinity;
  let bestMoves = [];
  for (const m of orderMoves(state, moves)) {
    const val = -negamax(applyMove(state, m), depth - 1, -Infinity, Infinity, budget);
    if (val > best + 0.001) {
      best = val;
      bestMoves = [m];
    } else if (Math.abs(val - best) < 0.001) {
      bestMoves.push(m);
    }
  }
  return bestMoves[Math.floor(rng() * bestMoves.length)] || moves[0];
}