const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const speedEl = document.querySelector("#speed");
const overlay = document.querySelector("#overlay");
const statusText = document.querySelector("#statusText");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const directionButtons = document.querySelectorAll("[data-dir]");

const tileCount = 24;
const startDelay = 150;
const minDelay = 58;
const speedStep = 12;
const speedScoreInterval = 3;
const bestKey = "neon-viper-best";

let snake;
let direction;
let queuedDirection;
let food;
let score;
let best;
let tickDelay;
let running;
let paused;
let gameTimer;
let ended;

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const opposite = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function setup() {
  best = Number(localStorage.getItem(bestKey)) || 0;
  resetGame();
  draw(performance.now());
  updateStats();
}

function resetGame() {
  snake = [
    { x: 12, y: 12 },
    { x: 11, y: 12 },
    { x: 10, y: 12 },
  ];
  direction = "right";
  queuedDirection = "right";
  score = 0;
  tickDelay = startDelay;
  running = false;
  paused = false;
  ended = false;
  food = createFood();
  clearTimeout(gameTimer);
  updateStats();
}

function startGame() {
  if (ended) {
    resetGame();
  }

  if (!running) {
    overlay.classList.remove("is-visible");
    running = true;
    paused = false;
    scheduleTick();
    return;
  }

  paused = !paused;
  overlay.classList.toggle("is-visible", paused);
  statusText.textContent = "Paused";
  startButton.textContent = "Resume";
  if (!paused) {
    overlay.classList.remove("is-visible");
    scheduleTick();
  }
}

function gameOver() {
  running = false;
  paused = false;
  ended = true;
  clearTimeout(gameTimer);
  best = Math.max(best, score);
  localStorage.setItem(bestKey, String(best));
  updateStats();
  statusText.textContent = "Game Over";
  startButton.textContent = "Restart";
  overlay.classList.add("is-visible");
}

function scheduleTick() {
  clearTimeout(gameTimer);
  if (running && !paused) {
    gameTimer = setTimeout(() => {
      step();
      scheduleTick();
    }, tickDelay);
  }
}

function step() {
  direction = queuedDirection;
  const velocity = directions[direction];
  const head = {
    x: snake[0].x + velocity.x,
    y: snake[0].y + velocity.y,
  };
  const willEat = head.x === food.x && head.y === food.y;
  const bodyToCheck = willEat ? snake : snake.slice(0, -1);

  const crashedIntoWall =
    head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const crashedIntoSelf = bodyToCheck.some((part) => part.x === head.x && part.y === head.y);

  if (crashedIntoWall || crashedIntoSelf) {
    gameOver();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += 1;
    tickDelay = Math.max(
      minDelay,
      startDelay - Math.floor(score / speedScoreInterval) * speedStep
    );
    food = createFood();
    updateStats();
  } else {
    snake.pop();
  }
}

function queueDirection(nextDirection) {
  if (!directions[nextDirection]) {
    return;
  }

  if (opposite[nextDirection] === direction || opposite[nextDirection] === queuedDirection) {
    return;
  }

  queuedDirection = nextDirection;
}

function createFood() {
  let nextFood;

  do {
    nextFood = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  } while (snake.some((part) => part.x === nextFood.x && part.y === nextFood.y));

  return nextFood;
}

function updateStats() {
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
  const speedLevel = 1 + Math.floor(score / speedScoreInterval);
  speedEl.textContent = `${speedLevel}x`;
}

function draw(time) {
  drawBackground(time);
  drawFood(time);
  drawSnake();
  requestAnimationFrame(draw);
}

function drawBackground(time) {
  const size = canvas.width / tileCount;
  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pulse = 0.14 + Math.sin(time / 620) * 0.05;
  ctx.strokeStyle = `rgba(32, 220, 255, ${pulse})`;
  ctx.lineWidth = 1;

  for (let i = 0; i <= tileCount; i += 1) {
    const pos = i * size;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(181, 64, 255, 0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
}

function drawSnake() {
  const size = canvas.width / tileCount;

  snake.forEach((part, index) => {
    const x = part.x * size;
    const y = part.y * size;
    const pad = index === 0 ? 4 : 5;
    const glow = index === 0 ? 24 : 15;
    const alpha = Math.max(0.38, 1 - index / (snake.length + 4));

    ctx.save();
    ctx.shadowColor = "#3dff8f";
    ctx.shadowBlur = glow;
    ctx.fillStyle = index === 0 ? "#a2ffc7" : `rgba(61, 255, 143, ${alpha})`;
    roundRect(x + pad, y + pad, size - pad * 2, size - pad * 2, 7);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(210, 255, 228, 0.58)";
    ctx.lineWidth = index === 0 ? 2 : 1;
    ctx.stroke();
    ctx.restore();
  });

  drawEyes(size);
}

function drawEyes(size) {
  const head = snake[0];
  const centerX = head.x * size + size / 2;
  const centerY = head.y * size + size / 2;
  const offset = 6;
  const eyeRadius = 2.6;
  const eyePositions = {
    right: [
      [centerX + offset, centerY - offset],
      [centerX + offset, centerY + offset],
    ],
    left: [
      [centerX - offset, centerY - offset],
      [centerX - offset, centerY + offset],
    ],
    up: [
      [centerX - offset, centerY - offset],
      [centerX + offset, centerY - offset],
    ],
    down: [
      [centerX - offset, centerY + offset],
      [centerX + offset, centerY + offset],
    ],
  };

  ctx.save();
  ctx.fillStyle = "#07110b";
  eyePositions[direction].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawFood(time) {
  const size = canvas.width / tileCount;
  const centerX = food.x * size + size / 2;
  const centerY = food.y * size + size / 2;
  const flicker = 0.72 + Math.random() * 0.24 + Math.sin(time / 65) * 0.16;
  const radius = size * (0.24 + Math.sin(time / 130) * 0.03);

  ctx.save();
  ctx.globalAlpha = Math.max(0.42, Math.min(1, flicker));
  ctx.shadowColor = "#f05dff";
  ctx.shadowBlur = 30 + Math.random() * 18;
  ctx.fillStyle = "#b540ff";
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#f05dff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius + 7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f7b8ff";
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}

function handleKeydown(event) {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  if (keyMap[event.key]) {
    event.preventDefault();
    queueDirection(keyMap[event.key]);
  }

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    startGame();
  }
}

startButton.addEventListener("click", () => {
  startGame();
});

pauseButton.addEventListener("click", () => {
  if (running) {
    startGame();
  }
});

directionButtons.forEach((button) => {
  button.addEventListener("click", () => queueDirection(button.dataset.dir));
});

window.addEventListener("keydown", handleKeydown);

setup();
