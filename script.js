const scoreValue = document.querySelector("#scoreValue");
const speedValue = document.querySelector("#speedValue");
const highScoreValue = document.querySelector("#highScoreValue");
const startBtn = document.querySelector("#startBtn");
const gameArea = document.querySelector("#gameArea");
const startScreen = document.querySelector("#startScreen");
const pauseScreen = document.querySelector("#pauseScreen");
const pauseScore = document.querySelector("#pauseScore");

// Constants
const AREA_HEIGHT = 1000;
const CAR_HEIGHT = 90;
const CAR_WIDTH = 50;
const COIN_SIZE = 30;
const ROAD_LINES_COUNT = 10;
const ENEMY_COUNT_BASE = 3;

// Audio Controller (Synth - No assets needed)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const playSound = (type) => {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'coin') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'start') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.5);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.5);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.5);
  }
};

let player = {
  speed: 5,
  score: 0,
  isGamePaused: false,
  start: false,
  x: 0,
  y: 0
};

let keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowRight: false,
  ArrowLeft: false,
  Space: false,
};

// Touch Control Variables
let touchActive = false;
let targetTouchX = 0;

let lines = [];
let enemies = [];
let coins = [];
let powerups = [];
let car;

let highScore = localStorage.getItem("highScore") || 0;
highScoreValue.textContent = highScore;

// Persistence
let totalCash = parseInt(localStorage.getItem("totalCash")) || 0;
const totalCashValue = document.querySelector("#totalCashValue");
if (totalCashValue) totalCashValue.textContent = totalCash;

startBtn.addEventListener("click", () => {
  start(1);
});
startBtn.addEventListener("touchstart", (e) => {
  e.preventDefault(); // Prevent ghost click
  e.stopPropagation(); // Stop bubbling
  start(1);
}, { passive: false });

document.addEventListener("keydown", pressOn);
document.addEventListener("keyup", pressOff);

// Touch Controls
document.addEventListener("touchstart", handleTouchStart, { passive: false });
document.addEventListener("touchmove", handleTouchMove, { passive: false }); // Add move listener
document.addEventListener("touchend", handleTouchEnd, { passive: false });

function handleTouchStart(e) {
  if (!player.start) return;
  if (e.target.closest('.hud') || e.target.closest('.start-screen') || e.target.closest('.pause-screen')) {
    return;
  }
  touchActive = true;
  targetTouchX = e.touches[0].clientX;
}

function handleTouchMove(e) {
  if (!player.start) return;
  e.preventDefault(); // Prevent scrolling while playing
  touchActive = true;
  targetTouchX = e.touches[0].clientX;
}

function handleTouchEnd(e) {
  e.preventDefault();
  touchActive = false;
  // Optional: keep moving or stop? Key steering stops when key up.
}

function updateTouchSteering(touchX) {
  // Deprecated in favor of direct follow logic in game loop
}

function pressOn(e) {
  e.preventDefault();
  keys[e.key] = true;
  if (e.code === "Space" && player.start) {
    // Space is now Shoot if game running, or Pause? Let's use 'P' for pause or dedicate Space to Shoot.
    // User likely wants action. Let's make Space = Shoot, 'P' = Pause.
    shoot();
  }
  if (e.key === "p" && player.start) {
    player.isGamePaused = !player.isGamePaused;
    if (player.isGamePaused) {
      pauseScreen.classList.remove("hide");
      pauseScore.textContent = `Current Score: ${player.score}`;
    } else {
      pauseScreen.classList.add("hide");
      window.requestAnimationFrame(playGame);
    }
  }
}

// Shooting
const shootBtn = document.getElementById("shootBtn");
shootBtn.addEventListener("touchstart", (e) => { e.preventDefault(); e.stopPropagation(); shoot(); }, { passive: false });
shootBtn.addEventListener("mousedown", (e) => { e.stopPropagation(); shoot(); });

let shots = [];

function shoot() {
  if (!player.start || player.isGamePaused) return;

  let shot = document.createElement("div");
  shot.classList.add("shot");
  shot.y = player.y;
  shot.style.top = `${player.y}px`;
  shot.style.left = `${player.x + 20}px`; // Center of car
  gameArea.appendChild(shot);
  shots.push(shot);

  // SFX?
}

function moveShots() {
  shots.forEach((shot, sIndex) => {
    shot.y -= 10; // Fast speed
    shot.style.top = `${shot.y}px`;

    // Remove if off screen
    if (shot.y < -50) {
      shot.remove();
      shots.splice(sIndex, 1);
      return;
    }

    // Check collision with enemies
    enemies.forEach((enemy, eIndex) => {
      if (isCollide(shot, enemy)) {
        // Destroy enemy
        enemy.y = -600;
        enemy.style.left = Math.floor(Math.random() * (gameArea.offsetWidth - 50)) + "px";

        // Destroy shot
        shot.remove();
        shots.splice(sIndex, 1);

        // Bonus
        player.score += 100;

        // Effect?
      }
    });
  });
}

function pressOff(e) {
  e.preventDefault();
  keys[e.key] = false;
}

function moveLines() {
  lines.forEach(function (item) {
    if (item.y >= 1000) {
      item.y -= 1000;
    }
    item.y += player.speed;
    item.style.top = item.y + "px";
  });
}

function isCollide(a, b) {
  let aRect = a.getBoundingClientRect();
  let bRect = b.getBoundingClientRect();
  let padding = 5;
  return !(
    aRect.bottom < bRect.top + padding ||
    aRect.top > bRect.bottom - padding ||
    aRect.right < bRect.left + padding ||
    aRect.left > bRect.right - padding
  );
}

function moveEnemy() {
  enemies.forEach(function (item) {
    if (isCollide(car, item)) {
      if (!player.shieldActive) {
        playSound('gameover');
        endGame();
      } else {
        // Shield collision effect?
        item.y = -600; // Just bounce enemy away?
      }
    }
    if (item.y >= 1000) {
      item.y = -600;
      item.style.left = Math.floor(Math.random() * (gameArea.offsetWidth - CAR_WIDTH)) + "px";
    }
    item.y += player.speed;
    item.style.top = item.y + "px";
  });
}

function moveCoins() {
  coins.forEach(function (item, index) {
    if (isCollide(car, item)) {
      playSound('coin');
      player.score += 500; // Bonus

      // Add to persistent bank
      totalCash += 100; // Coins give cash
      localStorage.setItem("totalCash", totalCash);
      if (totalCashValue) totalCashValue.textContent = totalCash;

      item.remove(); // Remove old element
      coins.splice(index, 1);
      spawnCoin(); // Spawn new one

      scoreValue.style.color = "#0aff0a";
      setTimeout(() => scoreValue.style.color = "white", 200);
    }

    // Magnet Logic
    if (player.magnetActive) {
      let coinCenterX = parseInt(item.style.left) + COIN_SIZE / 2;
      let carCenterX = player.x + CAR_WIDTH / 2;
      if (Math.abs(coinCenterX - carCenterX) < 300) { // Range
        item.style.left = (parseInt(item.style.left) + (carCenterX - coinCenterX) * 0.1) + "px";
      }
    }

    if (item.y >= 1000) {
      item.remove();
      coins.splice(index, 1);
      spawnCoin();
    } else {
      item.y += player.speed;
      item.style.top = item.y + "px";
    }
  });
}

function playGame() {
  if (player.isGamePaused || !player.start) {
    return;
  }
  moveLines();
  moveEnemy();
  moveCoins();
  movePowerups(); // Add this line
  moveShots(); // Add shots 
  let road = gameArea.getBoundingClientRect();

  if (keys.ArrowUp && player.y > (road.top + 70)) {
    player.y -= player.speed;
  }
  if (keys.ArrowDown && player.y < (road.height - CAR_HEIGHT - 20)) {
    player.y += player.speed;
  }
  if (keys.ArrowLeft && player.x > 0) {
    player.x -= player.speed;
  }
  if (keys.ArrowRight && player.x < (road.width - CAR_WIDTH)) {
    player.x += player.speed;
  }

  // Touch Follow Logic
  if (touchActive && player.start) {
    const roadRect = gameArea.getBoundingClientRect();
    const carCenter = player.x + (CAR_WIDTH / 2);
    // Calculate target relative to game area
    let relativeTarget = targetTouchX - roadRect.left;

    // Clamp target within road
    if (relativeTarget < CAR_WIDTH / 2) relativeTarget = CAR_WIDTH / 2;
    if (relativeTarget > road.width - CAR_WIDTH / 2) relativeTarget = road.width - CAR_WIDTH / 2;

    const diff = relativeTarget - carCenter;

    // Move towards target
    if (Math.abs(diff) > player.speed) {
      player.x += Math.sign(diff) * player.speed;
    } else {
      player.x += diff; // Snap if close
    }
  }

  car.style.left = `${player.x}px`;
  car.style.top = `${player.y}px`;

  player.score++;
  scoreValue.textContent = player.score;
  speedValue.textContent = player.speed;

  if (player.score % 500 === 0) {
    player.speed += 1;
  }

  // Dynamic Environment
  if (player.score > 2000) {
    gameArea.style.background = "#200020"; // Dark Purple
  } else if (player.score > 1000) {
    gameArea.style.background = "#001020"; // Dark Blue
  } else {
    gameArea.style.background = "#1a1a1a"; // Default
  }

  window.requestAnimationFrame(playGame);
}

function endGame() {
  player.start = false;
  if (player.score > highScore) {
    highScore = player.score;
    localStorage.setItem("highScore", highScore);
    highScoreValue.textContent = highScore;
  }
  startScreen.classList.remove("hide");
  startBtn.textContent = `Game Over - Restart (Score: ${player.score})`;
}

function start(level) {
  startScreen.classList.add("hide");
  gameArea.innerHTML = "";

  playSound('start');

  player.start = true;
  player.score = 0;
  player.speed = 5;
  player.isGamePaused = false;
  player.shieldActive = false;
  player.magnetActive = false;

  shootBtn.style.display = 'block'; // Show button

  scoreValue.textContent = "0";
  speedValue.textContent = player.speed;

  lines = [];
  for (let x = 0; x < ROAD_LINES_COUNT; x++) {
    let div = document.createElement("div");
    div.classList.add("line");
    div.y = x * 150;
    div.style.top = `${div.y}px`;
    gameArea.appendChild(div);
    lines.push(div);
  }

  car = document.createElement("div");
  car.setAttribute("class", "car");
  gameArea.appendChild(car);
  player.x = car.offsetLeft;
  player.y = car.offsetTop;

  enemies = [];
  const numEnemies = ENEMY_COUNT_BASE + level;
  for (let x = 0; x < numEnemies; x++) {
    let enemy = document.createElement("div");
    enemy.classList.add("enemy");
    enemy.y = (x + 1) * 350 * -1;
    enemy.style.top = `${enemy.y}px`;
    enemy.style.left = `${Math.floor(Math.random() * (gameArea.offsetWidth - CAR_WIDTH))}px`;
    gameArea.appendChild(enemy);
    enemies.push(enemy);
  }

  // Create Coins
  coins = [];
  for (let x = 0; x < 3; x++) {
    spawnCoin(x);
  }

  // Powerups Reset
  powerups = [];

  window.requestAnimationFrame(playGame);
}

function spawnCoin(offsetIndex) {
  let coin = document.createElement("div");
  coin.classList.add("coin");
  coin.innerHTML = "$";
  // If offsetIndex is provided, use it for initial spacing, else random far spawn
  let BaseY = offsetIndex !== undefined ? (offsetIndex + 1) * 600 * -1 - 1000 : -1000 - Math.random() * 2000;

  coin.y = BaseY;
  coin.style.top = `${coin.y}px`;
  coin.style.left = `${Math.floor(Math.random() * (gameArea.offsetWidth - COIN_SIZE))}px`;
  gameArea.appendChild(coin);
  coins.push(coin);
}

function spawnPowerup() {
  // 5% chance to spawn logic called in loop? Or just fixed interval.
  // Let's spawn 1 powerup occasionally
  if (powerups.length > 0) return; // Only 1 on screen at a time

  let type = Math.random();
  let pClass, pSymbol, pType;

  if (type < 0.33) { pType = 'shield'; pClass = 'shield'; pSymbol = '🛡️'; }
  else if (type < 0.66) { pType = 'nitro'; pClass = 'nitro'; pSymbol = '⚡'; }
  else { pType = 'magnet'; pClass = 'magnet'; pSymbol = '🧲'; }

  let p = document.createElement("div");
  p.classList.add("powerup", pClass);
  p.dataset.type = pType;
  p.innerHTML = pSymbol;

  p.y = -2000 - Math.random() * 1000;
  p.style.top = `${p.y}px`;
  p.style.left = `${Math.floor(Math.random() * (gameArea.offsetWidth - 35))}px`;
  gameArea.appendChild(p);
  powerups.push(p);
}

function movePowerups() {
  // Chance to spawn if empty
  if (powerups.length === 0 && Math.random() < 0.005) { // Approx every 3-4 seconds at 60fps
    spawnPowerup();
  }

  powerups.forEach(function (item, index) {
    if (isCollide(car, item)) {
      playSound('coin'); // Reuse coin sound for now
      activatePowerup(item.dataset.type);
      item.remove();
      powerups.splice(index, 1);
    } else if (item.y >= 1000) {
      item.remove();
      powerups.splice(index, 1);
    } else {
      item.y += player.speed;
      item.style.top = item.y + "px";
    }
  });
}

function activatePowerup(type) {
  if (type === 'shield') {
    player.shieldActive = true;
    car.style.boxShadow = "0 0 50px #00e5ff";
    setTimeout(() => {
      player.shieldActive = false;
      car.style.boxShadow = "";
    }, 5000); // 5 sec
  } else if (type === 'nitro') {
    let originalSpeed = player.speed;
    player.speed += 5;
    gameArea.style.borderLeft = "5px solid yellow";
    gameArea.style.borderRight = "5px solid yellow";
    setTimeout(() => {
      player.speed = originalSpeed;
      gameArea.style.borderLeft = "";
      gameArea.style.borderRight = "";
    }, 3000); // 3 sec speed
  } else if (type === 'magnet') {
    player.magnetActive = true;
    setTimeout(() => { player.magnetActive = false; }, 8000); // 8 sec
  }
}

function randomColor() {
  const simpleColors = [
    "#FF0000", // Red
    "#00FF00", // Green
    "#0000FF"  // Blue
  ];
  return simpleColors[Math.floor(Math.random() * simpleColors.length)];
}
