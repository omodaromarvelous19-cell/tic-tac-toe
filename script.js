// script.js — Glass Tic Tac Toe (PvP & PvC with Easy/Hard AI + full UI integration)

/* Element references (match your HTML) */
const boardEl = document.getElementById('board');
const cells = Array.from(document.querySelectorAll('.cell'));
const modeToggle = document.getElementById('modeToggle');
const resetBtn = document.getElementById('resetBtn');
const popup = document.getElementById('popup');
const popupMessage = document.getElementById('popupMessage');
const closePopup = document.getElementById('closePopup');

const xWinsSpan = document.getElementById('xWins');
const oWinsSpan = document.getElementById('oWins');
const drawsSpan = document.getElementById('draws');

const themeToggle = document.getElementById('themeToggle');
const themeName = document.getElementById('themeName');

const clickSound = document.getElementById('clickSound');
const winSound = document.getElementById('winSound');
const drawSound = document.getElementById('drawSound');

/* State */
let board = Array(9).fill(null); // null | 'X' | 'O'
let currentPlayer = 'X'; // 'X' starts
let gameActive = true;
let aiThinking = false;

// Mode cycle: 'pvc-hard' -> 'pvc-easy' -> 'pvp'
let modeCycle = ['pvc-hard', 'pvc-easy', 'pvp'];
let modeIndex = 0; // start default pvc-hard as requested earlier
let mode = modeCycle[modeIndex]; // current mode

// Scores persisted in localStorage under key 'ttt.scores'
let scores = { x: 0, o: 0, draws: 0 };

// Try load persisted state
function loadScores() {
  try {
    const raw = localStorage.getItem('ttt.scores');
    if (raw) scores = JSON.parse(raw);
  } catch (e) { /* ignore */ }
  updateScoreUI();
}
function saveScores() {
  try { localStorage.setItem('ttt.scores', JSON.stringify(scores)); } catch(e) {}
}
function updateScoreUI() {
  xWinsSpan.textContent = scores.x;
  oWinsSpan.textContent = scores.o;
  drawsSpan.textContent = scores.draws;
}

/* Theme persistence */
function loadTheme() {
  const t = localStorage.getItem('ttt.theme') || 'dark';
  if (t === 'light') document.body.classList.add('light');
  else document.body.classList.remove('light');
  themeName && (themeName.textContent = t === 'light' ? 'Glass Light' : 'Glass Dark');
}
function toggleTheme() {
  document.body.classList.toggle('light');
  const now = document.body.classList.contains('light') ? 'light' : 'dark';
  localStorage.setItem('ttt.theme', now);
  themeName && (themeName.textContent = now === 'light' ? 'Glass Light' : 'Glass Dark');
}

/* Winning combos */
const WIN_COMBOS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6] // diags
];

/* UTIL: play sound (safe) */
function playSound(el) {
  if (!el) return;
  try {
    el.currentTime = 0;
    el.play();
  } catch(e) { /* autoplay or user gesture might block until user interacts */ }
}

/* UX helpers */
function setStatus(msg) {
  const statusEl = document.getElementById('status');
  if (statusEl) statusEl.textContent = msg;
}

// Render the board UI from state
function renderBoard() {
  board.forEach((v, i) => {
    const cell = cells[i];
    cell.textContent = v || '';
    cell.classList.remove('x-enter', 'o-enter','winner');
    if (v === 'X') cell.classList.add('x-enter');
    if (v === 'O') cell.classList.add('o-enter');
  });
}

// Find winner or draw
function checkWinner(bd = board) {
  for (const combo of WIN_COMBOS) {
    const [a,b,c] = combo;
    if (bd[a] && bd[a] === bd[b] && bd[a] === bd[c]) {
      return { winner: bd[a], combo };
    }
  }
  // draw
  if (bd.every(Boolean)) return { winner: null, combo: null, draw: true };
  return null; // no result yet
}

function highlightCombo(combo) {
  if (!combo) return;
  combo.forEach(i => cells[i].classList.add('winner'));
}

// End the game with appropriate UI & scoring
function endGame(result) {
  gameActive = false;
  aiThinking = false;
  if (!result) return;
  if (result.draw) {
    playSound(drawSound);
    scores.draws++;
    saveScores(); updateScoreUI();
    popupMessage.textContent = 'Draw 🤝';
    popup.classList.add('show');
  } else if (result.winner) {
    const w = result.winner;
    highlightCombo(result.combo);
    playSound(winSound);
    if (w === 'X') scores.x++;
    else scores.o++;
    saveScores(); updateScoreUI();
    popupMessage.textContent = (w === 'X') ? 'Player X wins 🎉' : 'Player O wins 💻';
    popup.classList.add('show');
  }
}

/* Reset board for new round (not scores) */
function resetBoard() {
  board = Array(9).fill(null);
  currentPlayer = 'X';
  gameActive = true;
  aiThinking = false;
  renderBoard();
  popup.classList.remove('show');
  // update status
  if (mode.startsWith('pvc')) {
    setStatus('Your turn (X).');
  } else {
    setStatus('Player X turn.');
  }
  // If PvC and computer is X and we choose to let computer start (not implemented by default), we could
}

// Hard AI: minimax algorithm (returns best index for 'O' when called)
function minimax(newBoard, player) {
  // available spots
  const avail = newBoard.map((v,i) => v ? null : i).filter(v=>v!==null);
  const res = checkWinner(newBoard);
  if (res && res.winner === 'X') return {score: -10};
  if (res && res.winner === 'O') return {score: 10};
  if (res && res.draw) return {score: 0};

  const moves = [];
  for (const i of avail) {
    const move = {};
    move.index = i;
    newBoard[i] = player;
    const result = minimax(newBoard, player === 'O' ? 'X' : 'O');
    move.score = result.score;
    newBoard[i] = null;
    moves.push(move);
  }

  // choose best move for this player
  let bestMove;
  if (player === 'O') {
    // maximize
    let bestScore = -Infinity;
    for (const m of moves) {
      if (m.score > bestScore) { bestScore = m.score; bestMove = m; }
    }
  } else {
    // minimize
    let bestScore = Infinity;
    for (const m of moves) {
      if (m.score < bestScore) { bestScore = m.score; bestMove = m; }
    }
  }
  return bestMove || {index: avail[0], score: 0};
}

// Easy AI: random empty spot
function easyAiMove() {
  const empties = board.map((v,i)=> v ? null : i).filter(v=>v!==null);
  if (empties.length === 0) return null;
  return empties[Math.floor(Math.random()*empties.length)];
}

// Trigger AI turn depending on mode
async function aiTurn() {
  if (!gameActive || aiThinking) return;
  if (!mode.startsWith('pvc')) return;
  // AI plays as 'O' (computer)
  aiThinking = true;
  setStatus('Computer thinking...');
  // small delay for realism
  await new Promise(r => setTimeout(r, 450 + Math.random()*350));

  let pick = null;
  if (mode === 'pvc-easy') {
    pick = easyAiMove();
  } else {
    // pvc-hard (minimax)
    // If first move and center empty, try center for better play
    const empties = board.map((v,i)=> v ? null : i).filter(v=>v!==null);
    if (empties.length === 9) {
      pick = 4; // pick center for best play
    } else {
      const cloned = board.slice();
      const best = minimax(cloned, 'O');
      pick = best && typeof best.index === 'number' ? best.index : easyAiMove();
    }
  }

  if (typeof pick !== 'number') {
    aiThinking = false;
    return;
  }

  // Place O
  placeMark(pick, 'O');
  playSound(clickSound);

  // check winner
  const res = checkWinner(board);
  if (res) {
    endGame(res);
    return;
  }

  // switch back
  currentPlayer = 'X';
  aiThinking = false;
  setStatus('Your turn (X).');
}

// Place a mark (X or O) at index if valid
function placeMark(index, mark) {
  if (!gameActive) return false;
  if (board[index]) return false;
  board[index] = mark;
  renderBoard();
  // small visual sound
  return true;
}

/* Click handlers */
cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const idx = parseInt(cell.dataset.index,10);
    if (!gameActive || aiThinking) return;
    // PvP mode
    if (mode === 'pvp') {
      if (board[idx]) return;
      placeMark(idx, currentPlayer);
      playSound(clickSound);
      const res = checkWinner(board);
      if (res) { endGame(res); return; }
      currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
      setStatus(`Player ${currentPlayer} turn.`);
      return;
    }

    // PvC modes: player is X and plays only on X turn
    if (currentPlayer !== 'X') return;
    if (board[idx]) return;
    const ok = placeMark(idx, 'X');
    if (!ok) return;
    playSound(clickSound);

    const res = checkWinner(board);
    if (res) { endGame(res); return; }

    // switch to AI
    currentPlayer = 'O';
    setStatus('Computer turn...');
    // schedule AI
    setTimeout(() => aiTurn(), 350);
  });
});

/* Mode toggle: cycle modes and update UI text */
function updateModeUI() {
  if (mode === 'pvc-hard') modeToggle.textContent = '🎮 Play vs Computer (Hard)';
  else if (mode === 'pvc-easy') modeToggle.textContent = '🎮 Play vs Computer (Easy)';
  else modeToggle.textContent = '👫 Play vs Player';
}
modeToggle.addEventListener('click', () => {
  modeIndex = (modeIndex + 1) % modeCycle.length;
  mode = modeCycle[modeIndex];
  updateModeUI();
  resetRound();
});

/* Reset round but keep scores */
function resetRound() {
  resetBoard();
  renderBoard();
  // clear winner visuals
  cells.forEach(c => c.classList.remove('winner','x-enter','o-enter'));
}

/* Full reset: clear board + scores */
resetBtn.addEventListener('click', () => {
  scoresResetConfirm();
});

function scoresResetConfirm() {
  // simple confirm
  if (confirm('Reset scores and board?')) {
    scoresClear();
  } else {
    resetRound();
  }
}
function scoresClear() {
  scores = { x:0, o:0, draws:0 };
  saveScores();
  updateScoreUI();
  resetRound();
}

/* Popup handlers */
closePopup.addEventListener('click', () => {
  popup.classList.remove('show');
  resetRound();
});

/* Keyboard shortcuts: 1-9 map to cells left-to-right top-to-bottom,
   R resets, M cycles mode, T toggle theme */
document.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.isContentEditable)) return;
  const key = e.key.toLowerCase();
  if (key === 'r') { resetRound(); return; }
  if (key === 'm') { modeToggle.click(); return; }
  if (key === 't') { themeToggle.click(); return; }
  // numbers (allow 1-9 or Numpad)
  const num = parseInt(key, 10);
  if (!isNaN(num) && num >= 1 && num <= 9) {
    // map to index: 1->0, 2->1, ... 9->8
    const idx = num - 1;
    // simulate click
    cells[idx].click();
  }
});

/* Theme */
themeToggle.addEventListener('click', () => {
  toggleTheme();
});

/* Endgame check helper invoked after any move */
function postMoveCheck() {
  const res = checkWinner(board);
  if (res) {
    endGame(res);
    return true;
  }
  return false;
}

/* Initialize on load */
function init() {
  // ensure scores object exists (declared earlier)
  scores = scores || {x:0,o:0,draws:0};

  // load scores from storage
  const raw = localStorage.getItem('ttt.scores');
  if (raw) {
    try { scores = JSON.parse(raw); } catch(e) { scores = {x:0,o:0,draws:0}; }
  }
  updateScoreUI();

  loadTheme();

  // set initial mode UI text
  updateModeUI();

  // attach clickSound default safe (mute until user interacts)
  // reset board
  resetBoard();
  renderBoard();

  // If PvC and we want computer to start in some modes, you could trigger aiTurn here.
}
init();

/* Save scores on unload */
window.addEventListener('beforeunload', () => {
  try { localStorage.setItem('ttt.scores', JSON.stringify(scores)); } catch(e) {}
});

/* minor safety: expose some helpers for console debugging */
window.ttt = {
  board, resetRound, scores, playSound, modeCycle
};
