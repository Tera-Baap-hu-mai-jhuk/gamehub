import ChessGame from "./ChessGame";
import LudoGame from "./LudoGame";
import TicTacToeGame from "./TicTacToeGame";
import ConnectFourGame from "./ConnectFourGame";
import SnakeGame from "./SnakeGame";
import BreakoutGame from "./BreakoutGame";
import SpaceDodgerGame from "./SpaceDodgerGame";
import StarBlasterGame from "./StarBlasterGame";
import MiniGolfGame from "./MiniGolfGame";
import RacingGame from "./RacingGame";
import PlatformerGame from "./PlatformerGame";
import BlockDropGame from "./BlockDropGame";
import Game2048 from "./Game2048";
import MinesweeperGame from "./MinesweeperGame";
import SudokuGame from "./SudokuGame";
import MemoryGame from "./MemoryGame";
import WordScrambleGame from "./WordScrambleGame";
import SimonGame from "./SimonGame";

const GAME_VIEWS = {
  chess: ChessGame,
  ludo: LudoGame,
  "tic-tac-toe": TicTacToeGame,
  "connect-four": ConnectFourGame,
  snake: SnakeGame,
  breakout: BreakoutGame,
  "space-dodger": SpaceDodgerGame,
  "star-blaster": StarBlasterGame,
  "mini-golf": MiniGolfGame,
  "racing-sprint": RacingGame,
  "platform-dash": PlatformerGame,
  "block-drop": BlockDropGame,
  "2048": Game2048,
  minesweeper: MinesweeperGame,
  sudoku: SudokuGame,
  "memory-match": MemoryGame,
  "word-scramble": WordScrambleGame,
  "simon-sequence": SimonGame,
};

export default GAME_VIEWS;