const canvas = document.getElementById("gameBoard");
const ctx = canvas.getContext("2d");

const SIZE = 9;
const canvasSize = 720;
const cell = canvasSize / SIZE;

let board, selected, playerTraps, rivalTraps, playerScore, rivalScore, round, turn, running, hovered;
let soundEnabled = true;
let timerStart = 0;
let timerFrame = 0;

function resetRound() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  selected = null;
  hovered = null;
  playerTraps = 4;
  rivalTraps = 4;
  turn = "player";
  running = true;
  document.getElementById("turnLabel").textContent = "YOUR TURN";
  document.getElementById("statusText").textContent = "Select a tile to place your trap";
  document.getElementById("rivalPattern").textContent = "READING...";
  renderInventories();
  startTimer();
  draw();
}

function newGame() {
  playerScore = 0;
  rivalScore = 0;
  round = 1;
  document.getElementById("playerScore").textContent = "0";
  document.getElementById("rivalScore").textContent = "0";
  document.getElementById("roundNumber").textContent = "1 / 5";
  resetRound();
}

function renderInventories() {
  ["playerInventory", "rivalInventory"].forEach((id) => {
    const el = document.getElementById(id);
    el.innerHTML = "";
  });
  for (let i = 0; i < 4; i++) {
    const p = document.createElement("span");
    p.className = "trap-slot" + (i >= playerTraps ? " used" : "");
    document.getElementById("playerInventory").appendChild(p);

    const r = document.createElement("span");
    r.className = "trap-slot" + (i >= rivalTraps ? " used" : "");
    document.getElementById("rivalInventory").appendChild(r);
  }
  document.getElementById("playerAmmo").textContent = `${playerTraps} trap${playerTraps === 1 ? "" : "s"}`;
  document.getElementById("rivalAmmo").textContent = `${rivalTraps} trap${rivalTraps === 1 ? "" : "s"}`;
}

function draw() {
  ctx.clearRect(0, 0, canvasSize, canvasSize);
  ctx.fillStyle = "#dfe3d7";
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  ctx.strokeStyle = "rgba(25,33,29,.14)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, canvasSize);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(canvasSize, i * cell);
    ctx.stroke();
  }

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (board[y][x] !== 0) drawTrap(x, y, board[y][x]);
    }
  }

  if (selected) drawTrap(selected.x, selected.y, 1, true);
  if (hovered && !selected && turn === "player" && running && board[hovered.y][hovered.x] === 0) {
    ctx.fillStyle = "rgba(47,90,67,.12)";
    ctx.fillRect(hovered.x * cell + 2, hovered.y * cell + 2, cell - 4, cell - 4);
  }

  drawEdgeMarkers();
}

function drawTrap(x, y, type, preview = false) {
  const cx = x * cell + cell / 2;
  const cy = y * cell + cell / 2;
  ctx.save();
  ctx.globalAlpha = preview ? .45 : 1;
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);

  ctx.strokeStyle = type === 1 ? "#2f5a43" : "#da7037";
  ctx.fillStyle = type === 1 ? "#2f5a43" : "#da7037";
  ctx.lineWidth = 5;
  ctx.strokeRect(-16, -16, 32, 32);
  ctx.fillStyle = "#dfe3d7";
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();

  ctx.beginPath();
  ctx.fillStyle = type === 1 ? "#2f5a43" : "#da7037";
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEdgeMarkers() {
  ctx.fillStyle = "#2f5a43";
  ctx.fillRect(0, 0, 7, canvasSize);
  ctx.fillStyle = "#da7037";
  ctx.fillRect(canvasSize - 7, 0, 7, canvasSize);
}

function startTimer() {
  cancelAnimationFrame(timerFrame);
  timerStart = performance.now();
  const duration = 12_000;
  function tick(now) {
    const remaining = Math.max(0, 1 - (now - timerStart) / duration);
    document.getElementById("timerBar").style.transform = `scaleX(${remaining})`;
    if (remaining > 0 && running && turn === "player") timerFrame = requestAnimationFrame(tick);
  }
  timerFrame = requestAnimationFrame(tick);
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvasSize / rect.width;
  const scaleY = canvasSize / rect.height;
  return {
    x: Math.floor(((event.clientX - rect.left) * scaleX) / cell),
    y: Math.floor(((event.clientY - rect.top) * scaleY) / cell)
  };
}

function validMove(pos) {
  return pos.x >= 0 && pos.x < SIZE && pos.y >= 0 && pos.y < SIZE && board[pos.y][pos.x] === 0;
}

canvas.addEventListener("mousemove", (event) => {
  hovered = cellFromEvent(event);
  draw();
});

canvas.addEventListener("mouseleave", () => {
  hovered = null;
  draw();
});

canvas.addEventListener("click", (event) => {
  if (!running || turn !== "player") return;
  const pos = cellFromEvent(event);
  if (!validMove(pos)) return;
  if (playerTraps <= 0) return;

  if (!selected) {
    selected = pos;
  } else if (selected.x === pos.x && selected.y === pos.y) {
    selected = null;
  } else {
    selected = pos;
  }
  draw();
});

function deployTrap() {
  if (!running || turn !== "player" || !selected || playerTraps <= 0) return;
  board[selected.y][selected.x] = 1;
  playerTraps--;
  selected = null;
  renderInventories();
  playTone(180);
  draw();
  endPlayerMove();
}

document.getElementById("deployButton").addEventListener("click", deployTrap);
document.getElementById("newGame").addEventListener("click", newGame);
document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    deployTrap();
  }
});

function endPlayerMove() {
  turn = "rival";
  document.getElementById("turnLabel").textContent = "RIVAL TURN";
  document.getElementById("statusText").textContent = "Rival is reading the board...";
  document.getElementById("rivalPattern").textContent = "CALCULATING";
  cancelAnimationFrame(timerFrame);
  document.getElementById("timerBar").style.transform = "scaleX(0)";

  setTimeout(rivalMove, 650);
}

function rivalMove() {
  if (!running) return;

  if (rivalTraps > 0) {
    const open = [];
    for (let y = 1; y < SIZE - 1; y++) {
      for (let x = 1; x < SIZE - 1; x++) {
        if (board[y][x] === 0) open.push({ x, y, zone: Math.abs(y - 4) + Math.abs(x - 6) });
      }
    }
    open.sort((a, b) => a.zone - b.zone);
    const candidates = open.slice(0, 18);
    if (candidates.length) {
      const pos = candidates[Math.floor(Math.random() * candidates.length)];
      board[pos.y][pos.x] = 2;
      rivalTraps--;
      playTone(110);
      renderInventories();
    }
  }

  draw();
  document.getElementById("rivalPattern").textContent = rivalTraps < 3 ? "AGGRESSIVE" : "PATROLLING";

  setTimeout(() => {
    if (!running) return;
    turn = "player";
    document.getElementById("turnLabel").textContent = "YOUR TURN";
    document.getElementById("statusText").textContent = playerTraps ? "Select a tile to place your trap" : "No traps remaining";
    startTimer();

    if (playerTraps === 0 && rivalTraps === 0) finishRound();
  }, 700);
}

function finishRound() {
  running = false;
  const playerDominance = playerTraps === 0 ? 1 : 0;
  const winner = playerDominance >= 1 && Math.random() > .46 ? "player" : "rival";
  if (winner === "player") playerScore++;
  else rivalScore++;
  document.getElementById("playerScore").textContent = playerScore;
  document.getElementById("rivalScore").textContent = rivalScore;
  document.getElementById("turnLabel").textContent = winner === "player" ? "ROUND WON" : "ROUND LOST";
  document.getElementById("statusText").textContent = winner === "player" ? "The rival is sealed in. Round won." : "The line broke. Rival takes the round.";

  setTimeout(() => {
    if (round >= 5) {
      const matchWinner = playerScore >= rivalScore ? "YOU OWN THE LINE" : "RIVAL OWNS THE LINE";
      document.getElementById("turnLabel").textContent = "MATCH OVER";
      document.getElementById("statusText").textContent = matchWinner;
      return;
    }
    round++;
    document.getElementById("roundNumber").textContent = `${round} / 5`;
    resetRound();
  }, 1800);
}

function playTone(frequency) {
  if (!soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "triangle";
    gain.gain.setValueAtTime(.025, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .12);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + .12);
  } catch (_) {}
}

document.getElementById("soundButton").addEventListener("click", (event) => {
  soundEnabled = !soundEnabled;
  event.currentTarget.classList.toggle("muted", !soundEnabled);
});

const dialog = document.getElementById("howToDialog");
document.getElementById("howToButton").addEventListener("click", () => dialog.showModal());
document.getElementById("closeDialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

newGame();
