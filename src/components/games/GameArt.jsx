// Original 2D artwork for every game card — pure SVG, no remote images.
function Frame({ id, accent, ink, children }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className="h-full w-full">
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={ink} />
          <stop offset="0.55" stopColor="#0C111B" />
          <stop offset="1" stopColor="#080B12" />
        </linearGradient>
        <radialGradient id={`glow-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={accent} stopOpacity="0.45" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="120" fill={`url(#bg-${id})`} />
      <circle cx="80" cy="58" r="58" fill={`url(#glow-${id})`} />
      <g stroke="#FFFFFF" strokeOpacity="0.05" strokeWidth="1">
        <path d="M0 30H160M0 60H160M0 90H160M40 0V120M80 0V120M120 0V120" />
      </g>
      {children}
    </svg>
  );
}

function ChessArt({ id, accent }) {
  const squares = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if ((r + c) % 2 === 0) continue;
      squares.push(<rect key={`${r}-${c}`} x={48 + c * 16} y={26 + r * 16} width="16" height="16" fill={accent} fillOpacity="0.9" />);
    }
  }
  return (
    <Frame id={id} accent={accent} ink="#2A1E0F">
      <g transform="rotate(-6 80 58)">
        <rect x="48" y="26" width="64" height="64" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.55" />
        {squares}
        <text x="80" y="79" textAnchor="middle" fontSize="46" fill="#FFF7E6" fontFamily="Georgia, serif">
          ♞
        </text>
      </g>
      <circle cx="126" cy="30" r="9" fill={accent} fillOpacity="0.2" stroke={accent} strokeOpacity="0.6" />
      <circle cx="126" cy="30" r="2.4" fill={accent} />
    </Frame>
  );
}

function LudoArt({ id, accent }) {
  const colors = [accent, "#FFD166", "#3DDC97", "#5AA9FF"];
  return (
    <Frame id={id} accent={accent} ink="#2A0F12">
      <g transform="rotate(-4 80 58)">
        <rect x="34" y="42" width="92" height="32" rx="3" fill="#F6F1E7" />
        <rect x="64" y="18" width="32" height="80" rx="3" fill="#F6F1E7" />
        <rect x="58" y="36" width="44" height="44" rx="2" fill="#101521" />
        <path d="M80 38l18 20H62z" fill={colors[0]} />
        <path d="M80 78L62 58h36z" fill={colors[2]} />
        <path d="M58 58l20-18v36z" fill={colors[3]} />
        <path d="M102 58L82 40v36z" fill={colors[1]} />
        <g fill={colors[0]}>
          <circle cx="42" cy="50" r="4" />
          <circle cx="52" cy="58" r="4" />
        </g>
        <g fill={colors[2]}>
          <circle cx="72" cy="28" r="4" />
          <circle cx="88" cy="28" r="4" />
        </g>
        <g fill={colors[1]}>
          <circle cx="118" cy="50" r="4" />
          <circle cx="108" cy="58" r="4" />
        </g>
        <g fill={colors[3]}>
          <circle cx="72" cy="88" r="4" />
          <circle cx="88" cy="88" r="4" />
        </g>
      </g>
      <g transform="translate(124 24)">
        <rect width="22" height="22" rx="4" fill="#FFF7E6" />
        <circle cx="6" cy="6" r="1.8" fill="#101521" />
        <circle cx="16" cy="11" r="1.8" fill="#101521" />
        <circle cx="6" cy="16" r="1.8" fill="#101521" />
      </g>
    </Frame>
  );
}

function TicTacToeArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#171233">
      <g stroke={accent} strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round">
        <path d="M66 28v60M94 28v60M44 46h72M44 70h72" />
      </g>
      <g stroke="#FFF7E6" strokeWidth="5" strokeLinecap="round">
        <path d="M52 32l10 10M62 32L52 42" />
        <path d="M104 56l10 10M114 56l-10 10" />
      </g>
      <circle cx="80" cy="82" r="6" fill="none" stroke={accent} strokeWidth="5" />
      <circle cx="60" cy="82" r="6" fill="none" stroke="#3DDC97" strokeWidth="5" />
    </Frame>
  );
}

function ConnectFourArt({ id, accent }) {
  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 7; c++) {
      const filled = (r === 3 && c >= 2 && c <= 5) || (c === 3 && r >= 1);
      cells.push(
        <circle
          key={`${r}-${c}`}
          cx={36 + c * 14.5}
          cy={30 + r * 14.5}
          r="5.6"
          fill={filled ? accent : "#0D1220"}
          stroke="#FFFFFF"
          strokeOpacity="0.14"
        />
      );
    }
  }
  return (
    <Frame id={id} accent={accent} ink="#33240A">
      <rect x="28" y="22" width="104" height="74" rx="6" fill="#16203A" stroke="#FFFFFF" strokeOpacity="0.12" />
      {cells}
      <circle cx="103" cy="16" r="5.5" fill="#E5484D" />
    </Frame>
  );
}

function SnakeArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#08231A">
      <path
        d="M34 82h22V62h24V44h22v18h22"
        fill="none"
        stroke={accent}
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M34 82h22V62h24V44h22v18h22" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="4" strokeLinecap="round" />
      <circle cx="125" cy="62" r="9" fill={accent} />
      <circle cx="128" cy="59" r="2" fill="#08231A" />
      <circle cx="50" cy="40" r="6" fill="#FF5C5C" />
      <path d="M50 34c3-4 7-4 8-1" fill="none" stroke="#3DDC97" strokeWidth="2" strokeLinecap="round" />
    </Frame>
  );
}

function BreakoutArt({ id, accent }) {
  const bricks = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      bricks.push(
        <rect
          key={`${r}-${c}`}
          x={34 + c * 16}
          y={24 + r * 11}
          width="13"
          height="7"
          rx="1.5"
          fill={r === 0 ? accent : r === 1 ? "#FFD166" : "#5AA9FF"}
          fillOpacity={r === 0 ? 0.95 : 0.65}
        />
      );
    }
  }
  return (
    <Frame id={id} accent={accent} ink="#33190A">
      {bricks}
      <rect x="62" y="96" width="36" height="6" rx="3" fill="#FFF7E6" />
      <circle cx="100" cy="76" r="4.5" fill={accent} />
      <path d="M100 76l10-16" stroke={accent} strokeOpacity="0.4" strokeWidth="2" strokeDasharray="3 5" />
    </Frame>
  );
}

function SpaceDodgerArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#151033">
      <g stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5">
        <path d="M18 12l10 22M52 6l7 18M118 92l9 20M138 64l8 18M96 8l6 14" />
      </g>
      <g fill="#8E86A8" fillOpacity="0.55">
        <circle cx="34" cy="34" r="6" />
        <circle cx="126" cy="30" r="8" />
        <circle cx="110" cy="82" r="5" />
        <circle cx="46" cy="96" r="7" />
        <circle cx="72" cy="16" r="4" />
      </g>
      <path d="M80 44l12 26H68z" fill={accent} />
      <path d="M80 50l6 16h-12z" fill="#FFF7E6" fillOpacity="0.85" />
      <path d="M76 70h8l-4 10z" fill="#FFB020" />
      <circle cx="80" cy="86" r="3" fill={accent} fillOpacity="0.5" />
    </Frame>
  );
}

function StarBlasterArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#0A2230">
      <g fill="#FFFFFF" fillOpacity="0.35">
        <circle cx="24" cy="24" r="1.2" />
        <circle cx="140" cy="40" r="1.4" />
        <circle cx="52" cy="14" r="1" />
        <circle cx="118" cy="12" r="1.2" />
      </g>
      <path d="M80 68l11 22H69z" fill={accent} />
      <path d="M80 74l5 12H75z" fill="#FFF7E6" />
      <g stroke={accent} strokeWidth="2.5" strokeLinecap="round">
        <path d="M74 64V38M86 64V46" />
      </g>
      <g fill="none" stroke="#FF6B6B" strokeWidth="3">
        <circle cx="58" cy="30" r="7" />
        <circle cx="104" cy="22" r="6" />
      </g>
      <circle cx="58" cy="30" r="2" fill="#FF6B6B" />
      <circle cx="104" cy="22" r="2" fill="#FF6B6B" />
    </Frame>
  );
}

function MiniGolfArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#0E2A1B">
      <rect x="24" y="24" width="112" height="74" rx="10" fill="#2F7A4E" fillOpacity="0.55" />
      <rect x="24" y="24" width="112" height="74" rx="10" fill="none" stroke={accent} strokeOpacity="0.5" />
      <path d="M42 88c18-24 34-18 44-32s22-14 26-18" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeDasharray="3 5" />
      <ellipse cx="108" cy="62" rx="9" ry="6" fill="#08120D" />
      <path d="M108 60V34" stroke="#FFF7E6" strokeWidth="2" />
      <path d="M108 34l14 6-14 6z" fill="#FF6B6B" />
      <circle cx="44" cy="88" r="4.5" fill="#FFF7E6" />
    </Frame>
  );
}

function RacingArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#2A0B12">
      <path d="M54 120L70 0h20l16 120z" fill="#1A2130" />
      <path d="M54 120L70 0M106 120L90 0" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
      <g stroke="#FFD166" strokeWidth="2.5" strokeDasharray="7 9">
        <path d="M80 112V92M80 76V56M80 40V20" />
      </g>
      <g fill={accent}>
        <rect x="70" y="80" width="10" height="18" rx="2" />
        <rect x="84" y="46" width="9" height="16" rx="2" fillOpacity="0.65" />
        <rect x="66" y="26" width="8" height="14" rx="2" fillOpacity="0.4" />
      </g>
      <rect x="71.5" y="85" width="7" height="5" rx="1" fill="#0B0F18" />
    </Frame>
  );
}

function PlatformDashArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#2E2410">
      <g fill="#FFFFFF" fillOpacity="0.1">
        <rect x="28" y="84" width="34" height="6" rx="2" />
        <rect x="78" y="66" width="30" height="6" rx="2" />
        <rect x="116" y="48" width="26" height="6" rx="2" />
      </g>
      <rect x="38" y="68" width="11" height="16" rx="2" fill={accent} />
      <rect x="41" y="64" width="5" height="5" rx="1" fill={accent} />
      <circle cx="92" cy="58" r="4.5" fill="#FFD166" />
      <path d="M116 48V28" stroke="#FFF7E6" strokeWidth="2" />
      <path d="M116 28l12 5-12 5z" fill="#3DDC97" />
      <g stroke={accent} strokeOpacity="0.4" strokeWidth="2" strokeDasharray="4 4">
        <path d="M50 64c12-10 24-6 34-4" />
      </g>
    </Frame>
  );
}

function BlockDropArt({ id, accent }) {
  const cell = (x, y, c, o = 1) => <rect key={`${x}-${y}`} x={x} y={y} width="15" height="15" rx="2" fill={c} fillOpacity={o} stroke="#0A0F18" strokeWidth="1" />;
  return (
    <Frame id={id} accent={accent} ink="#0B1B33">
      <g>
        {cell(40, 26, accent)}
        {cell(56, 26, accent)}
        {cell(56, 42, accent)}
        {cell(72, 42, accent)}
      </g>
      <g>
        {cell(96, 30, "#FFD166", 0.85)}
        {cell(96, 46, "#FFD166", 0.85)}
        {cell(112, 46, "#FFD166", 0.85)}
        {cell(112, 62, "#FFD166", 0.85)}
      </g>
      <g fill="#FFFFFF" fillOpacity="0.12">
        <rect x="36" y="78" width="15" height="15" rx="2" />
        <rect x="52" y="78" width="15" height="15" rx="2" />
        <rect x="68" y="78" width="15" height="15" rx="2" />
        <rect x="84" y="78" width="15" height="15" rx="2" />
        <rect x="100" y="78" width="15" height="15" rx="2" />
        <rect x="116" y="78" width="15" height="15" rx="2" />
      </g>
    </Frame>
  );
}

function Game2048Art({ id, accent }) {
  const tiles = [
    { x: 30, v: "2", bg: "#EEE4DA", fg: "#3A2A1E" },
    { x: 66, v: "4", bg: "#EDE0C8", fg: "#3A2A1E" },
    { x: 102, v: "8", bg: accent, fg: "#FFF7E6" },
  ];
  return (
    <Frame id={id} accent={accent} ink="#33220F">
      <rect x="24" y="34" width="112" height="56" rx="8" fill="#1B140E" stroke="#FFFFFF" strokeOpacity="0.1" />
      {tiles.map((t) => (
        <g key={t.v}>
          <rect x={t.x} y="40" width="28" height="28" rx="4" fill={t.bg} />
          <text x={t.x + 14} y="60" textAnchor="middle" fontSize="15" fontWeight="700" fill={t.fg} fontFamily="system-ui, sans-serif">
            {t.v}
          </text>
        </g>
      ))}
      <rect x="56" y="74" width="28" height="10" rx="3" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="90" y="74" width="28" height="10" rx="3" fill="#FFFFFF" fillOpacity="0.1" />
    </Frame>
  );
}

function MinesweeperArt({ id, accent }) {
  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const revealed = (r + c) % 3 === 0;
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={46 + c * 13}
          y={28 + r * 13}
          width="12"
          height="12"
          fill={revealed ? "#0F1521" : "#2C3548"}
          stroke="#0B0F18"
          strokeWidth="1"
        />
      );
    }
  }
  return (
    <Frame id={id} accent={accent} ink="#1A2231">
      {cells}
      <circle cx="103" cy="60" r="4" fill="#0B0F18" />
      <g stroke={accent} strokeWidth="1.6" strokeLinecap="round">
        <path d="M103 53v-4M103 67v4M96 60h-4M110 60h4M98 55l-3-3M108 65l3 3M108 55l3-3M98 65l-3 3" />
      </g>
      <path d="M59 66V48" stroke="#FFF7E6" strokeWidth="2" />
      <path d="M59 48l10 4-10 4z" fill="#FF6B6B" />
    </Frame>
  );
}

function SudokuArt({ id, accent }) {
  const lines = [];
  for (let i = 0; i <= 9; i++) {
    const thick = i % 3 === 0;
    const p = 44 + i * 8;
    lines.push(
      <path key={`v${i}`} d={`M${p} 24V96`} stroke={accent} strokeOpacity={thick ? 0.65 : 0.22} strokeWidth={thick ? 1.6 : 0.8} />,
      <path key={`h${i}`} d={`M44 ${24 + i * 8}H116`} stroke={accent} strokeOpacity={thick ? 0.65 : 0.22} strokeWidth={thick ? 1.6 : 0.8} />
    );
  }
  return (
    <Frame id={id} accent={accent} ink="#221B33">
      {lines}
      <g fill="#FFF7E6" fontSize="7.5" fontFamily="system-ui, sans-serif" textAnchor="middle">
        <text x="52" y="36">5</text>
        <text x="76" y="36">3</text>
        <text x="100" y="52">7</text>
        <text x="60" y="60">9</text>
        <text x="92" y="68">4</text>
        <text x="108" y="84">2</text>
        <text x="68" y="84">6</text>
      </g>
      <circle cx="76" cy="60" r="4" fill={accent} fillOpacity="0.22" stroke={accent} strokeOpacity="0.6" />
    </Frame>
  );
}

function MemoryArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#331C27">
      <g transform="rotate(-8 66 60)">
        <rect x="44" y="36" width="34" height="46" rx="5" fill="#16202F" stroke={accent} strokeOpacity="0.5" />
        <text x="61" y="66" textAnchor="middle" fontSize="20" fill={accent}>
          ◆
        </text>
      </g>
      <g transform="rotate(7 96 60)">
        <rect x="82" y="36" width="34" height="46" rx="5" fill={accent} fillOpacity="0.9" />
        <text x="99" y="66" textAnchor="middle" fontSize="20" fill="#331C27">
          ★
        </text>
      </g>
      <circle cx="126" cy="28" r="3" fill={accent} fillOpacity="0.5" />
      <circle cx="36" cy="88" r="2.4" fill={accent} fillOpacity="0.4" />
    </Frame>
  );
}

function WordScrambleArt({ id, accent }) {
  const letters = ["W", "O", "R", "D"];
  return (
    <Frame id={id} accent={accent} ink="#2E2A18">
      {letters.map((l, i) => (
        <g key={l} transform={`rotate(${(i - 1.5) * 3} ${42 + i * 22} 60)`}>
          <rect x={34 + i * 22} y="46" width="19" height="24" rx="3" fill={accent} fillOpacity={i === 1 ? 0.35 : 0.92} />
          <text x={43.5 + i * 22} y="63" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2E2A18" fontFamily="system-ui, sans-serif">
            {l}
          </text>
        </g>
      ))}
      <rect x="122" y="46" width="19" height="24" rx="3" fill="none" stroke={accent} strokeDasharray="3 3" />
      <text x="131.5" y="63" textAnchor="middle" fontSize="13" fontWeight="700" fill={accent} fontFamily="system-ui, sans-serif">
        ?
      </text>
    </Frame>
  );
}

function SimonArt({ id, accent }) {
  return (
    <Frame id={id} accent={accent} ink="#0B2230">
      <rect x="52" y="26" width="28" height="28" rx="4" fill="#3DDC97" fillOpacity="0.35" />
      <rect x="82" y="26" width="28" height="28" rx="4" fill="#FFD166" fillOpacity="0.95" />
      <rect x="52" y="56" width="28" height="28" rx="4" fill="#FF6B6B" fillOpacity="0.35" />
      <rect x="82" y="56" width="28" height="28" rx="4" fill="#5AA9FF" fillOpacity="0.35" />
      <circle cx="81" cy="55" r="5" fill="#0B0F18" stroke={accent} strokeOpacity="0.5" />
      <circle cx="130" cy="34" r="4" fill={accent} fillOpacity="0.4" />
      <circle cx="130" cy="50" r="3" fill={accent} fillOpacity="0.25" />
    </Frame>
  );
}

const ART = {
  chess: ChessArt,
  ludo: LudoArt,
  "tic-tac-toe": TicTacToeArt,
  "connect-four": ConnectFourArt,
  snake: SnakeArt,
  breakout: BreakoutArt,
  "space-dodger": SpaceDodgerArt,
  "star-blaster": StarBlasterArt,
  "mini-golf": MiniGolfArt,
  "racing-sprint": RacingArt,
  "platform-dash": PlatformDashArt,
  "block-drop": BlockDropArt,
  "2048": Game2048Art,
  minesweeper: MinesweeperArt,
  sudoku: SudokuArt,
  "memory-match": MemoryArt,
  "word-scramble": WordScrambleArt,
  "simon-sequence": SimonArt,
};

export default function GameArt({ game }) {
  const Art = ART[game.id] || ChessArt;
  return <Art id={game.id} accent={game.accent} />;
}