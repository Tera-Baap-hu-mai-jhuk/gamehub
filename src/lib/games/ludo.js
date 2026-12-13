// Complete local Ludo rules engine. One coordinate model drives both rules and rendering.
// Token position: -1 yard · 0..50 shared track · 51..56 home lane · 57 finished.
export const TRACK = [
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
];

export const STARTS = [1, 14, 27, 40];
// safe: the four start squares plus four designated stars
export const SAFE = new Set([1, 14, 27, 40, 9, 22, 35, 48]);

export const COLORS = [
  { seat: 0, key: "red", name: "Red", hex: "#FF6B6B", soft: "#FFD3D3", yard: "top-left" },
  { seat: 1, key: "green", name: "Green", hex: "#3DDC97", soft: "#CFF6E6", yard: "top-right" },
  { seat: 2, key: "yellow", name: "Yellow", hex: "#FFD166", soft: "#FFF0C6", yard: "bottom-right" },
  { seat: 3, key: "blue", name: "Blue", hex: "#5AA9FF", soft: "#D3E8FF", yard: "bottom-left" },
];

export const HOME_LANES = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
];

export const YARD_SPOTS = [
  [[2, 2], [2, 4], [4, 2], [4, 4]],
  [[2, 10], [2, 12], [4, 10], [4, 12]],
  [[10, 10], [10, 12], [12, 10], [12, 12]],
  [[10, 2], [10, 4], [12, 2], [12, 4]],
];

export const FINISH_SPOTS = [
  [[7.1, 6.4], [6.6, 7.1], [7.1, 7.6], [7.6, 7.1]],
  [[6.4, 7.9], [7.1, 7.4], [7.6, 7.9], [7.1, 8.4]],
  [[7.9, 8.6], [8.4, 7.9], [7.9, 7.4], [7.4, 7.9]],
  [[8.6, 7.1], [7.9, 7.6], [7.4, 7.1], [7.9, 6.6]],
];

export function createGame({ playerCount = 2, humanSeat = 0, difficulty = "medium" } = {}) {
  const seats = [];
  if (playerCount === 2) seats.push(humanSeat, (humanSeat + 2) % 4);
  else if (playerCount === 3) seats.push(humanSeat, (humanSeat + 1) % 4, (humanSeat + 2) % 4);
  else seats.push(0, 1, 2, 3);
  const ordered = [...new Set(seats)].sort((a, b) => a - b);

  return {
    players: ordered.map((seat) => ({
      seat,
      color: COLORS[seat],
      isBot: seat !== humanSeat,
      tokens: [-1, -1, -1, -1],
    })),
    turn: ordered.indexOf(humanSeat),
    dice: null,
    sixes: 0,
    winner: null,
    log: ["New game. Roll a 6 to leave the yard."],
    difficulty,
  };
}

export function cloneGame(s) {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, tokens: p.tokens.slice() })),
    log: s.log.slice(),
  };
}

export function rollDie(rng = Math.random) {
  return 1 + Math.floor(rng() * 6);
}

export function globalCell(seat, pos) {
  if (pos < 0 || pos > 50) return null;
  return (STARTS[seat] + pos) % 52;
}

export function isSafeCell(seat, pos) {
  const g = globalCell(seat, pos);
  return g != null && SAFE.has(g);
}

export function legalMovesFor(state, playerIndex, die) {
  const player = state.players[playerIndex];
  const moves = [];
  player.tokens.forEach((pos, token) => {
    if (pos === 57) return;
    if (pos === -1) {
      if (die === 6) moves.push({ token, from: -1, to: 0, captures: [] });
      return;
    }
    const to = pos + die;
    if (to > 57) return; // exact roll required to finish
    const move = { token, from: pos, to, captures: [] };
    if (to <= 50) {
      const cell = globalCell(player.seat, to);
      if (!SAFE.has(cell)) {
        state.players.forEach((opp, oi) => {
          if (oi === playerIndex) return;
          opp.tokens.forEach((opos, oti) => {
            if (opos >= 0 && opos <= 50 && globalCell(opp.seat, opos) === cell) {
              move.captures.push({ player: oi, token: oti });
            }
          });
        });
      }
    }
    moves.push(move);
  });
  return moves;
}

function nextTurn(s) {
  const next = cloneGame(s);
  next.turn = (s.turn + 1) % s.players.length;
  next.sixes = 0;
  next.dice = null;
  return next;
}

export function roll(state, die) {
  const s = cloneGame(state);
  s.dice = die;
  const player = s.players[s.turn];
  s.sixes = die === 6 ? s.sixes + 1 : 0;
  if (s.sixes >= 3) {
    s.log = [`${player.color.name} rolled a third 6 — turn forfeited.`, ...s.log].slice(0, 6);
    s.sixes = 0;
    s.dice = null;
    return { state: nextTurn(s), moves: [], forfeit: true };
  }
  const moves = legalMovesFor(s, s.turn, die);
  if (moves.length === 0) {
    s.log = [`${player.color.name} rolled ${die} — no legal move.`, ...s.log].slice(0, 6);
  }
  return { state: s, moves, forfeit: false };
}

export function applyMove(state, playerIndex, move, die) {
  const s = cloneGame(state);
  const player = s.players[playerIndex];
  player.tokens[move.token] = move.to;

  if (move.captures && move.captures.length) {
    move.captures.forEach((c) => {
      s.players[c.player].tokens[c.token] = -1;
    });
    s.log = [`${player.color.name} captured ${move.captures.length} token(s)!`, ...s.log].slice(0, 6);
  }
  if (move.to === 57) {
    s.log = [`${player.color.name} brought a token home.`, ...s.log].slice(0, 6);
  }

  if (player.tokens.every((t) => t === 57)) {
    s.winner = playerIndex;
    s.dice = null;
    s.log = [`${player.color.name} wins the game!`, ...s.log].slice(0, 6);
    return s;
  }

  s.dice = null;
  if (die === 6) return s; // extra roll
  return nextTurn(s);
}

export function passTurn(state) {
  return nextTurn(state);
}

export function finishedCount(player) {
  return player.tokens.filter((t) => t === 57).length;
}

export function scoreMove(state, playerIndex, move, difficulty) {
  const player = state.players[playerIndex];
  let score = 0;
  if (move.to === 57) score += 1000;
  if (move.captures.length) score += 420 + move.captures.length * 80;
  if (move.from === -1) score += 260;
  if (move.to >= 51 && move.to <= 56) score += 130;
  score += move.to * 2;
  if (move.to <= 50 && SAFE.has(globalCell(player.seat, move.to))) score += 45;

  if (difficulty === "hard" && move.to <= 50) {
    const cell = globalCell(player.seat, move.to);
    if (!SAFE.has(cell)) {
      state.players.forEach((opp, oi) => {
        if (oi === playerIndex) return;
        opp.tokens.forEach((opos) => {
          if (opos < 0 || opos > 50) return;
          const oc = globalCell(opp.seat, opos);
          const gap = (cell - oc + 52) % 52;
          if (gap >= 1 && gap <= 6) score -= 90;
        });
      });
    }
  }
  return score;
}

export function chooseBotMove(state, playerIndex, moves, difficulty = "medium", rng = Math.random) {
  if (!moves.length) return null;
  if (difficulty === "easy") return moves[Math.floor(rng() * moves.length)];
  const scored = moves.map((m) => ({ m, s: scoreMove(state, playerIndex, m, difficulty) + rng() * 8 }));
  scored.sort((a, b) => b.s - a.s);
  return scored[0].m;
}

export function tokenPoint(seat, tokenIndex, pos) {
  if (pos === -1) {
    const [r, c] = YARD_SPOTS[seat][tokenIndex];
    return { r: r + 0.5, c: c + 0.5 };
  }
  if (pos >= 51 && pos <= 56) {
    const [r, c] = HOME_LANES[seat][pos - 51];
    return { r: r + 0.5, c: c + 0.5 };
  }
  if (pos === 57) {
    const [r, c] = FINISH_SPOTS[seat][tokenIndex];
    return { r, c };
  }
  const [r, c] = TRACK[globalCell(seat, pos)];
  return { r: r + 0.5, c: c + 0.5 };
}