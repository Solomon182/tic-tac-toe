// The browser owns the active game and session scoreboard.
// Flask owns only the permanent overall X/O counters.
const $ = (id) => document.getElementById(id);
const SESSION_KEY = "tic-tac-toe-current-session-v2";
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 4, 6], [0, 4, 8],
];
const emptyGame = () => ({
  board: Array(9).fill(""), turn: "X", winner: null, status: "playing",
  scores: { X: 0, O: 0, draws: 0 }, round: 1, pendingWin: null,
});

function loadGame() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (parsed && Array.isArray(parsed.board) && parsed.board.length === 9 &&
        ["X", "O"].includes(parsed.turn) &&
        ["playing", "won", "draw"].includes(parsed.status) &&
        parsed.scores && Number.isInteger(parsed.round) && parsed.round > 0) {
      return parsed;
    }
  } catch (_) { /* Ignore invalid or inaccessible local storage. */ }
  return emptyGame();
}

let game = loadGame();
let submittingWin = false;
let totalsRequestInProgress = false;

function saveGame() {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(game)); }
  catch (_) { /* Game can still be played without persistence. */ }
}

function showError(message = "") { $("error").textContent = message; }

function render() {
  $("turn").textContent = game.status === "playing" ? game.turn : "—";
  $("score-x").textContent = game.scores.X;
  $("score-o").textContent = game.scores.O;
  $("score-draws").textContent = game.scores.draws;
  $("round").textContent = `Round ${game.round}`;
  $("status").textContent = game.status === "won" ? `Player ${game.winner} wins! 🎉`
    : game.status === "draw" ? "It's a draw!" : `Player ${game.turn}'s turn`;
  $("next-round").classList.toggle("hidden", game.status === "playing");
  // Prevent starting a new round while a win is waiting to reach the server.
  $("next-round").disabled = Boolean(game.pendingWin);
  $("new-match").disabled = Boolean(game.pendingWin);
  $("board").replaceChildren();
  game.board.forEach((mark, cell) => {
    const button = document.createElement("button");
    button.className = "cell" + (mark === "O" ? " o" : "");
    button.textContent = mark;
    button.setAttribute("aria-label", `Cell ${cell + 1}: ${mark || "empty"}`);
    button.disabled = Boolean(mark) || game.status !== "playing";
    button.addEventListener("click", () => play(cell));
    $("board").appendChild(button);
  });
}

function findWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function play(cell) {
  if (game.status !== "playing" || game.board[cell]) return;
  game.board[cell] = game.turn;
  const winner = findWinner(game.board);
  if (winner) {
    game.winner = winner;
    game.status = "won";
    game.scores[winner] += 1; // Immediately update LOCAL current-match score.
    game.pendingWin = winner; // Win must be sent to the server once.
  } else if (game.board.every(Boolean)) {
    game.status = "draw";
    game.scores.draws += 1;
  } else {
    game.turn = game.turn === "X" ? "O" : "X";
  }
  saveGame();
  render();
  showError();
  if (winner) submitWin();
}

async function getOverallWins() {
  if (totalsRequestInProgress) return;
  totalsRequestInProgress = true;
  try {
    const response = await fetch("/wins", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    updateOverall(await response.json());
    $("sync-status").textContent = "Overall wins synchronized with server";
    $("sync-status").classList.remove("warning");
  } catch (err) {
    $("sync-status").textContent = "Server unavailable; retrying every 3 seconds";
    $("sync-status").classList.add("warning");
  } finally {
    totalsRequestInProgress = false;
  }
}

function updateOverall(wins) {
  $("total-x").textContent = wins.x;
  $("total-o").textContent = wins.o;
}

async function submitWin() {
  if (!game.pendingWin || submittingWin) return;
  submittingWin = true;
  const winner = game.pendingWin;
  try {
    const response = await fetch(`/win/${winner.toLowerCase()}`, { method: "POST" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    updateOverall(await response.json());
    game.pendingWin = null;
    saveGame();
    showError();
    $("sync-status").textContent = "Win recorded on server";
    $("sync-status").classList.remove("warning");
  } catch (err) {
    showError("Couldn't record the win. Check the server and reload to retry.");
  } finally {
    submittingWin = false;
    render();
  }
}

$("next-round").addEventListener("click", () => {
  if (game.status === "playing" || game.pendingWin) return;
  game.board = Array(9).fill("");
  game.turn = "X";
  game.winner = null;
  game.status = "playing";
  game.round += 1;
  saveGame();
  render();
});

$("new-match").addEventListener("click", () => {
  if (game.pendingWin || !confirm("Reset the current session scores? All-time wins are kept.")) return;
  game = emptyGame();
  saveGame();
  render();
  showError();
});

render();
getOverallWins();
if (game.pendingWin) submitWin();
setInterval(getOverallWins, 3000);
