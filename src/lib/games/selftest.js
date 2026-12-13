import { GAMES } from "./registry";
import * as chess from "./chess";
import * as ludo from "./ludo";
import * as ttt from "./tictactoe";
import * as c4 from "./connect4";
import * as g2048 from "./game2048";
import * as ms from "./minesweeper";
import * as sudoku from "./sudoku";
import * as block from "./blockdrop";
import { WORDS, normalize, scramble } from "./words";

const EXPECTED = [
  "chess", "ludo", "tic-tac-toe", "connect-four", "snake", "breakout", "space-dodger",
  "star-blaster", "mini-golf", "racing-sprint", "platform-dash", "block-drop", "2048",
  "minesweeper", "sudoku", "memory-match", "word-scramble", "simon-sequence",
];

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sq = chess.squareIndex;

function assert(cond, message) {
  if (!cond) throw new Error(message || "assertion failed");
}

export function runTests() {
  const results = [];
  const run = (group, name, fn) => {
    try {
      fn();
      results.push({ group, name, pass: true, detail: "" });
    } catch (e) {
      results.push({ group, name, pass: false, detail: e?.message || String(e) });
    }
  };

  /* ---------------- registry ---------------- */
  run("Registry", "Exactly 18 games", () => assert(GAMES.length === 18, `found ${GAMES.length}`));
  run("Registry", "Stable IDs match the spec", () => {
    const ids = GAMES.map((g) => g.id);
    assert(ids.length === new Set(ids).size, "duplicate IDs");
    assert(JSON.stringify(ids) === JSON.stringify(EXPECTED), ids.join(","));
  });
  run("Registry", "Every entry is complete", () => {
    for (const g of GAMES) {
      assert(g.title && g.description && g.mode && g.controls, `incomplete ${g.id}`);
      assert(["strategy", "arcade", "sports", "platformer", "puzzle", "casual"].includes(g.category), `bad category ${g.id}`);
      assert(["high", "low"].includes(g.scoreMode), `bad score mode ${g.id}`);
    }
  });

  /* ---------------- chess ---------------- */
  run("Chess", "20 legal opening moves", () => {
    assert(chess.legalMoves(chess.newGame()).length === 20);
  });
  run("Chess", "Illegal move rejected", () => {
    const moves = chess.legalMoves(chess.newGame());
    assert(!moves.some((m) => m.from === sq("e2") && m.to === sq("e5")));
  });
  run("Chess", "Fool's mate is checkmate", () => {
    let s = chess.newGame();
    for (const [a, b] of [["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]) {
      const mv = chess.legalMoves(s).find((m) => m.from === sq(a) && m.to === sq(b));
      assert(mv, `missing ${a}${b}`);
      s = chess.applyMove(s, mv);
    }
    const st = chess.status(s);
    assert(st.over && st.result === "checkmate", `got ${st.result}`);
  });
  run("Chess", "Castling available both sides", () => {
    const s = chess.fromFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const moves = chess.legalMoves(s);
    assert(moves.some((m) => m.castle === "K"), "no kingside castle");
    assert(moves.some((m) => m.castle === "Q"), "no queenside castle");
  });
  run("Chess", "Castling moves the rook", () => {
    const s = chess.fromFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const mv = chess.legalMoves(s).find((m) => m.castle === "K");
    const next = chess.applyMove(s, mv);
    assert(next.board[61] === "wR" && next.board[63] === null);
  });
  run("Chess", "En passant removes the captured pawn", () => {
    const s = chess.fromFen("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    const mv = chess.legalMoves(s).find((m) => m.ep);
    assert(mv, "no en passant move");
    const next = chess.applyMove(s, mv);
    assert(next.board[sq("d5")] === null);
    assert(next.board[sq("d6")] === "wP");
  });
  run("Chess", "Promotion offers four pieces", () => {
    const s = chess.fromFen("8/P7/8/8/8/8/8/K6k w - - 0 1");
    assert(chess.legalMoves(s).filter((m) => m.promo).length === 4);
  });
  run("Chess", "Pinned piece cannot expose its king", () => {
    const s = chess.fromFen("k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1");
    const moves = chess.legalMoves(s);
    assert(moves.length > 0);
    const rookMoves = moves.filter((m) => m.from === sq("e2"));
    assert(rookMoves.length > 0, "pinned rook has no moves");
    assert(rookMoves.every((m) => m.to % 8 === 4), "pinned rook left the e-file");
  });
  run("Chess", "Stalemate detected", () => {
    const s = chess.fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    const st = chess.status(s);
    assert(st.over && st.result === "stalemate", `got ${st.result}`);
  });
  run("Chess", "Insufficient material is a draw", () => {
    const s = chess.fromFen("8/8/8/4k3/8/8/8/4K3 w - - 0 1");
    const st = chess.status(s);
    assert(st.over && st.result === "draw");
  });
  run("Chess", "Moves never mutate the previous position", () => {
    const s = chess.newGame();
    const mv = chess.legalMoves(s)[0];
    chess.applyMove(s, mv);
    assert(s.board[mv.from] !== null);
  });
  run("Chess", "Bot returns a legal move", () => {
    const s = chess.newGame();
    const legal = chess.legalMoves(s);
    for (const level of ["easy", "medium"]) {
      const mv = chess.chooseBotMove(s, level, seeded(level.length));
      assert(legal.some((m) => m.from === mv.from && m.to === mv.to), `${level} bot illegal`);
    }
  });

  /* ---------------- ludo ---------------- */
  run("Ludo", "52 unique track cells", () => {
    assert(ludo.TRACK.length === 52);
    assert(new Set(ludo.TRACK.map(([r, c]) => `${r},${c}`)).size === 52);
  });
  run("Ludo", "Six home-lane cells per player", () => {
    assert(ludo.HOME_LANES.length === 4 && ludo.HOME_LANES.every((l) => l.length === 6));
  });
  run("Ludo", "Tokens leave the yard only on a six", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    assert(ludo.legalMovesFor(s, 0, 3).length === 0);
    assert(ludo.legalMovesFor(s, 0, 6).length === 4);
  });
  run("Ludo", "Exact roll required to finish", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    s.players[0].tokens = [56, -1, -1, -1];
    assert(ludo.legalMovesFor(s, 0, 1).some((m) => m.to === 57));
    assert(ludo.legalMovesFor(s, 0, 2).length === 0);
  });
  run("Ludo", "Capture on an unsafe square", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    s.players[0].tokens = [5, -1, -1, -1];
    s.players[1].tokens = [32, -1, -1, -1];
    const mv = ludo.legalMovesFor(s, 0, 1).find((m) => m.token === 0);
    assert(mv.captures.length === 1, "capture missing");
    const next = ludo.applyMove(s, 0, mv, 1);
    assert(next.players[1].tokens[0] === -1);
  });
  run("Ludo", "Safe square prevents capture", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    s.players[0].tokens = [7, -1, -1, -1];
    s.players[1].tokens = [34, -1, -1, -1];
    const mv = ludo.legalMovesFor(s, 0, 1).find((m) => m.token === 0);
    assert(mv.captures.length === 0, "captured on a safe square");
  });
  run("Ludo", "A six grants an extra roll", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    const mv = ludo.legalMovesFor(s, 0, 6)[0];
    const next = ludo.applyMove(s, 0, mv, 6);
    assert(next.turn === 0);
  });
  run("Ludo", "Third consecutive six forfeits the turn", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    s.sixes = 2;
    const res = ludo.roll(s, 6);
    assert(res.forfeit === true);
    assert(res.state.turn === 1);
  });
  run("Ludo", "Four tokens home wins", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    s.players[0].tokens = [57, 57, 57, 56];
    const mv = ludo.legalMovesFor(s, 0, 1).find((m) => m.token === 3);
    const next = ludo.applyMove(s, 0, mv, 1);
    assert(next.winner === 0);
  });
  run("Ludo", "Bot only chooses legal moves", () => {
    const s = ludo.createGame({ playerCount: 2, humanSeat: 0 });
    const moves = ludo.legalMovesFor(s, 0, 6);
    const mv = ludo.chooseBotMove(s, 0, moves, "hard", seeded(5));
    assert(moves.includes(mv));
  });

  /* ---------------- tic-tac-toe ---------------- */
  run("Tic-Tac-Toe", "Hard bot cannot be beaten", () => {
    const canXWin = (board, turn) => {
      const w = ttt.winnerOf(board);
      if (w) return w.player === "X";
      if (turn === "X") {
        for (let i = 0; i < 9; i++) {
          if (board[i]) continue;
          const b = board.slice();
          b[i] = "X";
          if (canXWin(b, "O")) return true;
        }
        return false;
      }
      const mv = ttt.chooseMove(board, "O", "hard");
      const b = board.slice();
      b[mv] = "O";
      return canXWin(b, "X");
    };
    assert(canXWin(ttt.emptyBoard(), "X") === false, "a winning line for X exists");
  });
  run("Tic-Tac-Toe", "Win and draw detection", () => {
    const win = ttt.winnerOf(["X", "X", "X", "O", "O", null, null, null, null]);
    assert(win && win.player === "X");
    const draw = ttt.winnerOf(["X", "O", "X", "X", "O", "O", "O", "X", "X"]);
    assert(draw && draw.player === "draw");
  });
  run("Tic-Tac-Toe", "No moves after a result", () => {
    const full = ["X", "O", "X", "X", "O", "O", "O", "X", "X"];
    assert(ttt.chooseMove(full, "O", "hard") === null);
  });

  /* ---------------- connect four ---------------- */
  run("Connect Four", "Horizontal win detected", () => {
    let b = c4.emptyBoard();
    for (const col of [0, 1, 2, 3]) b = c4.drop(b, col, "R");
    const w = c4.winnerOf(b);
    assert(w && w.player === "R");
  });
  run("Connect Four", "Bot takes an immediate win", () => {
    let b = c4.emptyBoard();
    for (const col of [0, 1, 2]) b = c4.drop(b, col, "Y");
    b = c4.drop(b, 0, "R");
    b = c4.drop(b, 1, "R");
    assert(c4.chooseBotMove(b, "Y", "medium", seeded(2)) === 3);
  });
  run("Connect Four", "Bot blocks an immediate loss", () => {
    let b = c4.emptyBoard();
    for (const col of [0, 1, 2]) b = c4.drop(b, col, "R");
    b = c4.drop(b, 6, "Y");
    b = c4.drop(b, 6, "Y");
    assert(c4.chooseBotMove(b, "Y", "medium", seeded(3)) === 3);
  });
  run("Connect Four", "Bot never picks a full column", () => {
    let b = c4.emptyBoard();
    for (let i = 0; i < 6; i++) b = c4.drop(b, 0, i % 2 ? "R" : "Y");
    const mv = c4.chooseBotMove(b, "Y", "easy", seeded(9));
    assert(mv !== 0);
    assert(!b[mv] || b[mv].length < 6);
  });
  run("Connect Four", "Full board without four is a draw", () => {
    const DRAW = ["RYYRRY", "YRRYYY", "RYYRYR", "YRRRYR", "YYRYRY", "RYYYRY", "RRYRRR"];
    const board = DRAW.map((col) => col.split(""));
    const w = c4.winnerOf(board);
    assert(w && w.player === "draw", w ? w.player : "no result");
    assert(c4.legalColumns(board).length === 0);
  });

  /* ---------------- 2048 ---------------- */
  run("2048", "Merges once per move", () => {
    const res = g2048.slideLine([2, 2, 2, 2]);
    assert(res.line.join(",") === "4,4,0,0", res.line.join(","));
    assert(res.gained === 8);
  });
  run("2048", "Merged tiles never chain", () => {
    const res = g2048.slideLine([4, 4, 8, 0]);
    assert(res.line.join(",") === "8,8,0,0", res.line.join(","));
  });
  run("2048", "Invalid move spawns no tile", () => {
    const grid = [[2, 4, 8, 16], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    const res = g2048.move(grid, "left", () => 0.5);
    assert(res.moved === false);
    assert(res.grid === grid);
  });
  run("2048", "No-move detection on a full board", () => {
    const grid = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]];
    assert(g2048.canMove(grid) === false);
  });

  /* ---------------- minesweeper ---------------- */
  run("Minesweeper", "First reveal is always safe", () => {
    const rng = seeded(7);
    const next = ms.reveal(ms.createGame("easy"), 40, rng);
    assert(next.started === true);
    assert(next.cells[40].mine === false);
    assert(next.cells[40].revealed === true);
  });
  run("Minesweeper", "Adjacent counts are correct", () => {
    const rng = seeded(11);
    const g = ms.reveal(ms.createGame("easy"), 0, rng);
    for (let i = 0; i < g.cells.length; i++) {
      if (g.cells[i].mine) continue;
      const r = Math.floor(i / g.cols);
      const c = i % g.cols;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < g.rows && cc >= 0 && cc < g.cols && g.cells[rr * g.cols + cc].mine) count++;
        }
      }
      assert(g.cells[i].count === count, `cell ${i}`);
    }
  });
  run("Minesweeper", "Clearing every safe cell wins", () => {
    const rng = seeded(3);
    let g = ms.reveal(ms.createGame("easy"), 0, rng);
    for (let i = 0; i < g.cells.length; i++) {
      if (!g.cells[i].mine && !g.cells[i].revealed) g = ms.reveal(g, i, rng);
    }
    assert(g.won === true);
  });

  /* ---------------- sudoku ---------------- */
  run("Sudoku", "Every puzzle matches a valid solution", () => {
    for (const diff of ["easy", "medium", "hard"]) {
      for (const entry of sudoku.PUZZLES[diff]) {
        const puzzle = entry.puzzle.split("").map(Number);
        const solution = entry.solution.split("").map(Number);
        assert(puzzle.every((v, i) => v === 0 || v === solution[i]), `${diff} clue mismatch`);
        assert(sudoku.isComplete(solution), `${diff} solution invalid`);
      }
    }
  });
  run("Sudoku", "Conflicts are detected", () => {
    const board = new Array(81).fill(0);
    board[0] = 5;
    board[1] = 5;
    assert(sudoku.conflicts(board, 0) === true);
    board[1] = 4;
    assert(sudoku.conflicts(board, 0) === false);
  });

  /* ---------------- block drop ---------------- */
  run("Block Drop", "Four rotations restore the shape", () => {
    let shape = [[1, 1, 1, 1]];
    for (let i = 0; i < 4; i++) shape = block.rotateCW(shape);
    assert(JSON.stringify(shape) === JSON.stringify([[1, 1, 1, 1]]));
  });
  run("Block Drop", "Full lines clear and score", () => {
    const grid = block.emptyGrid();
    grid[19] = new Array(block.COLS).fill("#fff");
    const res = block.clearLines(grid);
    assert(res.cleared === 1);
    assert(res.grid[0].every((v) => !v));
  });
  run("Block Drop", "Walls and floor collide", () => {
    assert(block.collides(block.emptyGrid(), [[1, 1]], -1, 0) === true);
    assert(block.collides(block.emptyGrid(), [[1, 1]], 0, 0) === false);
  });

  /* ---------------- words ---------------- */
  run("Word Scramble", "Scrambles differ but keep the letters", () => {
    for (const entry of WORDS) {
      const mixed = scramble(entry.w, seeded(entry.w.length * 7));
      assert(mixed !== entry.w, `unchanged ${entry.w}`);
      assert(mixed.split("").sort().join("") === entry.w.split("").sort().join(""), `letters changed ${entry.w}`);
    }
  });
  run("Word Scramble", "Answers are normalised", () => {
    assert(normalize("  planet ") === "PLANET");
  });

  return results;
}