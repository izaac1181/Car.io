const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const codeScreen = document.getElementById("codeScreen");
const homeScreen = document.getElementById("homeScreen");
const codeForm = document.getElementById("codeForm");
const accessCodeInput = document.getElementById("accessCode");
const codeError = document.getElementById("codeError");
const gameList = document.querySelector(".game-list");
const gamesScrollUpButton = document.getElementById("gamesScrollUp");
const gamesScrollDownButton = document.getElementById("gamesScrollDown");
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOver");
const finalScoreEl = document.getElementById("finalScore");
const coinsEl = document.getElementById("coins");
const carNameEl = document.getElementById("carName");
const carBenefitEl = document.getElementById("carBenefit");
const carActionButton = document.getElementById("carAction");
const gameShell = document.querySelector(".game-shell");
const brakeButton = document.getElementById("brakeButton");
const audioToggle = document.getElementById("audioToggle");
const soundProfiles = {
  start: { notes: [523, 659, 784], duration: 0.16, spacing: 0.055, volume: 0.065 },
  ui: { notes: [660], duration: 0.07, volume: 0.035 },
  move: { notes: [390], duration: 0.045, volume: 0.025 },
  rotate: { notes: [500, 720], duration: 0.08, spacing: 0.035, volume: 0.035 },
  place: { notes: [300, 410], duration: 0.09, spacing: 0.025, waveform: "triangle", volume: 0.045 },
  clear: { notes: [660, 880, 1100], duration: 0.19, spacing: 0.045, volume: 0.055 },
  coin: { notes: [880, 1175], duration: 0.12, spacing: 0.04, volume: 0.05 },
  launch: { notes: [280, 560], duration: 0.13, spacing: 0.04, waveform: "triangle", volume: 0.055 },
  impact: { notes: [145, 95], duration: 0.16, spacing: 0.025, waveform: "triangle", volume: 0.065, pitchEnd: 0.62 },
  jump: { notes: [420, 660], duration: 0.14, spacing: 0.04, volume: 0.045 },
  portal: { notes: [440, 660, 990], duration: 0.2, spacing: 0.035, volume: 0.04 },
  attack: { notes: [175, 120], duration: 0.09, spacing: 0.025, waveform: "square", volume: 0.04, pitchEnd: 0.72 },
  damage: { notes: [220, 165], duration: 0.22, spacing: 0.035, waveform: "triangle", volume: 0.06, pitchEnd: 0.65 },
  warning: { notes: [740, 520], duration: 0.18, spacing: 0.11, volume: 0.035 },
  win: { notes: [523, 659, 784, 1047], duration: 0.23, spacing: 0.065, volume: 0.06 },
  lose: { notes: [392, 294, 196], duration: 0.25, spacing: 0.08, waveform: "triangle", volume: 0.055, pitchEnd: 0.7 },
};
let audioMuted = localStorage.getItem("nightDriverAudioMuted") === "true";
let audioContext = null;

function updateAudioToggle() {
  audioToggle.textContent = audioMuted ? "SOUND OFF" : "SOUND ON";
  audioToggle.setAttribute("aria-label", audioMuted ? "Unmute game audio" : "Mute game audio");
  audioToggle.setAttribute("aria-pressed", String(audioMuted));
}

function playSound(name) {
  if (audioMuted) return;
  const profile = soundProfiles[name];
  if (!profile) return;
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  if (!audioContext) audioContext = new AudioContextType();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => console.warn("Unable to resume game audio:", error));
  }

  const now = audioContext.currentTime;
  profile.notes.forEach((frequency, index) => {
    const startAt = now + index * (profile.spacing || 0);
    const endAt = startAt + profile.duration;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = profile.waveform || "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(35, frequency * (profile.pitchEnd || 0.82)),
      endAt,
    );
    volume.gain.setValueAtTime(0.0001, startAt);
    volume.gain.linearRampToValueAtTime(profile.volume, startAt + Math.min(0.012, profile.duration / 3));
    volume.gain.exponentialRampToValueAtTime(0.0001, endAt);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(endAt + 0.01);
  });
}

audioToggle.addEventListener("click", () => {
  audioMuted = !audioMuted;
  localStorage.setItem("nightDriverAudioMuted", String(audioMuted));
  updateAudioToggle();
  if (!audioMuted) playSound("ui");
});
updateAudioToggle();

const vehicles = [
  {
    id: "starter",
    name: "Starter",
    price: 0,
    benefit: "Balanced handling",
    bodyColor: "#f5f6f8",
    trimColor: "#ff4b31",
    maxSpeed: 520,
    handling: 1,
    collisionScale: 1,
  },
  {
    id: "sprinter",
    name: "Sprinter",
    price: 12,
    benefit: "Quicker steering",
    bodyColor: "#4db7a8",
    trimColor: "#d8fff2",
    maxSpeed: 540,
    handling: 1.25,
    collisionScale: 1,
  },
  {
    id: "roadster",
    name: "Roadster",
    price: 30,
    benefit: "Higher top speed",
    bodyColor: "#f7b84b",
    trimColor: "#fff0bc",
    maxSpeed: 620,
    handling: 1.08,
    collisionScale: 1,
  },
  {
    id: "phantom",
    name: "Phantom",
    price: 55,
    benefit: "Smaller crash zone",
    bodyColor: "#8d79d8",
    trimColor: "#e5dcff",
    maxSpeed: 580,
    handling: 1.18,
    collisionScale: 0.78,
  },
];
const vehiclesById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
const unlockedCars = new Set(
  (localStorage.getItem("nightDriverUnlockedCars") || "starter")
    .split(",")
    .filter((id) => vehiclesById.has(id)),
);
unlockedCars.add("starter");
let selectedCarId = localStorage.getItem("nightDriverSelectedCar") || "starter";
if (!unlockedCars.has(selectedCarId)) selectedCarId = "starter";
let previewCarIndex = Math.max(0, vehicles.findIndex((vehicle) => vehicle.id === selectedCarId));
const savedCoins = Number(
  localStorage.getItem("nightDriverPitCoins") ??
  localStorage.getItem("nightDriverCoins") ??
  0,
);
let devModeEnabled = false;

const state = {
  running: false,
  score: 0,
  best: Number(localStorage.getItem("nightDriverBest") || 0),
  coins: Number.isFinite(savedCoins) ? Math.max(0, savedCoins) : 0,
  speed: 280,
  braking: false,
  elapsed: 0,
  roadOffset: 0,
  lastTime: 0,
  spawnTimer: 0,
  coinSpawnTimer: 0,
  shake: 0,
};
if (localStorage.getItem("nightDriverPitCoins") === null) {
  localStorage.setItem("nightDriverPitCoins", String(state.coins));
}

const player = {
  x: 0,
  y: 0,
  width: 48,
  height: 88,
  targetX: 0,
  vehicle: vehiclesById.get(selectedCarId),
};
let cars = [];
let coins = [];
let particles = [];

bestEl.textContent = state.best;
updateCoinHud();
renderGarage();

function updateCoinHud() {
  coinsEl.textContent = state.coins;
  document.getElementById("jumperCoinBalance").textContent = state.coins;
  document.getElementById("jumperShopCoinBalance").textContent = state.coins;
  document.getElementById("slicksTrackCoinBalance").textContent = state.coins;
  document.getElementById("slicksShopBalance").textContent = state.coins;
  document.getElementById("mazeShopBalance").textContent = state.coins;
}

function changePitCoins(amount) {
  if (devModeEnabled) return;
  state.coins = Math.max(0, state.coins + amount);
  localStorage.setItem("nightDriverPitCoins", String(state.coins));
  updateCoinHud();
  renderGarage();
  if (typeof renderJumperShop === "function") renderJumperShop();
  if (typeof renderSlicksShop === "function") renderSlicksShop();
  renderMazeShop();
}

function renderGarage() {
  const vehicle = vehicles[previewCarIndex];
  const isUnlocked = unlockedCars.has(vehicle.id);
  carNameEl.textContent = vehicle.name;
  carBenefitEl.textContent = vehicle.benefit;
  carActionButton.disabled = isUnlocked
    ? vehicle.id === selectedCarId
    : state.coins < vehicle.price;
  carActionButton.textContent = isUnlocked
    ? vehicle.id === selectedCarId ? "Selected" : "Select car"
    : `Unlock · ${vehicle.price} Pit Coins`;
}

function updateGameScrollButtons() {
  const maxScroll = gameList.scrollHeight - gameList.clientHeight;
  gamesScrollUpButton.disabled = gameList.scrollTop <= 0;
  gamesScrollDownButton.disabled = gameList.scrollTop >= maxScroll - 1;
}

function scrollGameList(direction) {
  gameList.scrollBy({
    top: direction * Math.max(180, gameList.clientHeight * 0.8),
    behavior: "smooth",
  });
}

function populateDevLevelSelect(select, levelCount, currentIndex = 0) {
  select.replaceChildren();
  for (let index = 0; index < levelCount; index++) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `Level ${index + 1}`;
    select.append(option);
  }
  select.value = String(currentIndex);
}

function enableDevMode() {
  devModeEnabled = true;
  state.coins = Infinity;
  gameShell.classList.add("dev-mode");
  populateDevLevelSelect(document.getElementById("birdsLevelSelect"), birdsLevels.length);
  populateDevLevelSelect(document.getElementById("jumperLevelSelect"), JUMPER_LEVELS.length);
  updateCoinHud();
  renderGarage();
  if (typeof renderJumperShop === "function") renderJumperShop();
  if (typeof renderSlicksShop === "function") renderSlicksShop();
  renderMazeShop();
}

codeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const isDevMode = accessCodeInput.value === "devmode";
  if (!isDevMode && accessCodeInput.value !== "1181159357") {
    codeError.textContent = "That code isn't right. Try again.";
    accessCodeInput.value = "";
    accessCodeInput.setAttribute("aria-invalid", "true");
    accessCodeInput.focus();
    return;
  }

  if (isDevMode) enableDevMode();
  codeError.textContent = "";
  accessCodeInput.removeAttribute("aria-invalid");
  codeScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
  document.getElementById("driveFastCard").focus();
});

accessCodeInput.addEventListener("input", () => {
  codeError.textContent = "";
  accessCodeInput.removeAttribute("aria-invalid");
});

gameList.addEventListener("scroll", updateGameScrollButtons);
gamesScrollUpButton.addEventListener("click", () => scrollGameList(-1));
gamesScrollDownButton.addEventListener("click", () => scrollGameList(1));
window.addEventListener("resize", updateGameScrollButtons);

function saveUnlockedCars() {
  localStorage.setItem("nightDriverUnlockedCars", [...unlockedCars].join(","));
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (!player.y) {
    player.x = rect.width / 2;
    player.targetX = player.x;
  }
  player.y = rect.height - 150;
  player.x = nearestLaneCenter(player.x, rect.width);
  player.targetX = nearestLaneCenter(player.targetX, rect.width);
}

function laneWidth() {
  return canvas.clientWidth * 0.76 / 3;
}

function laneCenter(lane, width = canvas.clientWidth) {
  return width * 0.12 + (width * 0.76 / 3) * (lane + 0.5);
}

function nearestLaneCenter(x, width = canvas.clientWidth) {
  const lane = Math.round((x - width * 0.12) / (width * 0.76 / 3) - 0.5);
  return laneCenter(Math.max(0, Math.min(2, lane)), width);
}

function reset() {
  const width = canvas.clientWidth;
  playSound("start");
  state.running = true;
  state.score = 0;
  state.elapsed = 0;
  state.speed = 280;
  state.braking = false;
  brakeButton.classList.remove("braking");
  brakeButton.setAttribute("aria-pressed", "false");
  state.roadOffset = 0;
  state.lastTime = performance.now();
  state.spawnTimer = 0.25;
  state.coinSpawnTimer = 0.8;
  state.shake = 0;
  cars = [];
  coins = [];
  particles = [];
  player.vehicle = vehiclesById.get(selectedCarId);
  player.x = width / 2;
  player.targetX = player.x;
  scoreEl.textContent = "0";
  gameShell.classList.add("running");
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  requestAnimationFrame(loop);
}

function spawnCar() {
  const width = canvas.clientWidth;
  const roadLeft = width * 0.12;
  const lane = Math.floor(Math.random() * 3);
  const laneCenter = roadLeft + laneWidth() * (lane + 0.5);
  const colors = ["#ff4b31", "#f7b84b", "#4db7a8", "#8d79d8", "#d8dde7"];
  cars.push({
    x: laneCenter,
    y: -110,
    width: 44,
    height: 78,
    color: colors[Math.floor(Math.random() * colors.length)],
  });
}

function spawnCoin() {
  const coin = { y: -30, radius: 12 };
  const availableLanes = [0, 1, 2].filter((lane) => {
    const x = laneCenter(lane);
    return !cars.some((car) =>
      Math.abs(car.x - x) < car.width / 2 + coin.radius &&
      Math.abs(car.y - coin.y) < car.height / 2 + coin.radius
    );
  });
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  coins.push({ x: laneCenter(lane), ...coin });
}

function update(dt) {
  const height = canvas.clientHeight;
  state.elapsed += dt;
  const cruiseSpeed = Math.min(player.vehicle.maxSpeed, 280 + state.elapsed * 16);
  const targetSpeed = state.braking ? Math.max(140, cruiseSpeed * 0.45) : cruiseSpeed;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * (state.braking ? 7 : 1.5));
  state.roadOffset = (state.roadOffset + state.speed * dt) % 72;
  player.x += (player.targetX - player.x) * Math.min(1, dt * 12 * player.vehicle.handling);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnCar();
    const minDelay = Math.max(0.55, 1.08 - state.elapsed * 0.008);
    state.spawnTimer = minDelay * (0.78 + Math.random() * 0.48);
  }

  state.coinSpawnTimer -= dt;
  if (state.coinSpawnTimer <= 0) {
    spawnCoin();
    state.coinSpawnTimer = 2.6 + Math.random() * 1.8;
  }

  for (const car of cars) car.y += state.speed * dt;
  cars = cars.filter((car) => {
    if (car.y > height + 100) {
      state.score += 1;
      scoreEl.textContent = state.score;
      return false;
    }
    return true;
  });

  for (const coin of coins) coin.y += state.speed * dt;
  coins = coins.filter((coin) => {
    if (
      Math.abs(player.x - coin.x) < player.width * 0.55 + coin.radius &&
      Math.abs(player.y - coin.y) < player.height * 0.45 + coin.radius
    ) {
      if (!devModeEnabled) {
        state.coins += 1;
        localStorage.setItem("nightDriverPitCoins", String(state.coins));
      }
      playSound("coin");
      updateCoinHud();
      renderGarage();
      return false;
    }
    return coin.y < height + coin.radius;
  });

  for (const car of cars) {
    const hitbox = player.vehicle.collisionScale;
    if (
      Math.abs(player.x - car.x) < (player.width * hitbox + car.width) * 0.38 &&
      Math.abs(player.y - car.y) < (player.height * hitbox + car.height) * 0.38
    ) {
      crash();
      break;
    }
  }

  particles = particles.filter((particle) => particle.life > 0);
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.shake = Math.max(0, state.shake - dt * 2);
}

function crash() {
  state.running = false;
  playSound("impact");
  state.braking = false;
  gameShell.classList.remove("running");
  brakeButton.classList.remove("braking");
  brakeButton.setAttribute("aria-pressed", "false");
  state.shake = 1;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem("nightDriverBest", String(state.best));
  }
  bestEl.textContent = state.best;
  finalScoreEl.textContent = state.score;

  for (let i = 0; i < 28; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 220;
    particles.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + Math.random() * 0.5,
    });
  }
  setTimeout(() => gameOverScreen.classList.remove("hidden"), 220);
}

function drawRoad(width, height) {
  ctx.fillStyle = "#171d29";
  ctx.fillRect(0, 0, width, height);

  const roadLeft = width * 0.12;
  const roadRight = width * 0.88;
  ctx.fillStyle = "#222936";
  ctx.fillRect(roadLeft, 0, roadRight - roadLeft, height);

  ctx.fillStyle = "#343c49";
  ctx.fillRect(roadLeft - 5, 0, 5, height);
  ctx.fillRect(roadRight, 0, 5, height);

  ctx.setLineDash([28, 44]);
  ctx.lineDashOffset = -state.roadOffset;
  ctx.strokeStyle = "rgba(206, 214, 224, 0.42)";
  ctx.lineWidth = 3;
  for (let i = 1; i < 3; i++) {
    const x = roadLeft + (roadRight - roadLeft) * (i / 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(255,255,255,0.018)";
  for (let y = -60 + state.roadOffset; y < height; y += 72) {
    ctx.fillRect(roadLeft, y, roadRight - roadLeft, 2);
  }
}

function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawCar(car, isPlayer = false) {
  ctx.save();
  ctx.translate(car.x, car.y);

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, car.height * 0.38, car.width * 0.62, car.height * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isPlayer ? car.vehicle.bodyColor : car.color;
  ctx.beginPath();
  ctx.moveTo(-car.width * 0.38, car.height * 0.5);
  ctx.lineTo(-car.width * 0.46, car.height * 0.18);
  ctx.lineTo(-car.width * 0.31, -car.height * 0.38);
  ctx.quadraticCurveTo(0, -car.height * 0.56, car.width * 0.31, -car.height * 0.38);
  ctx.lineTo(car.width * 0.46, car.height * 0.18);
  ctx.lineTo(car.width * 0.38, car.height * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#111722";
  ctx.beginPath();
  ctx.moveTo(-car.width * 0.25, -car.height * 0.27);
  ctx.lineTo(car.width * 0.25, -car.height * 0.27);
  ctx.lineTo(car.width * 0.33, car.height * 0.05);
  ctx.lineTo(-car.width * 0.33, car.height * 0.05);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isPlayer ? car.vehicle.trimColor : "#ffdca3";
  ctx.fillRect(-car.width * 0.34, car.height * 0.34, 8, 5);
  ctx.fillRect(car.width * 0.34 - 8, car.height * 0.34, 8, 5);

  if (isPlayer) {
    ctx.fillStyle = car.vehicle.trimColor;
    ctx.fillRect(-car.width * 0.08, -car.height * 0.5, car.width * 0.16, car.height * 0.09);
  }
  ctx.restore();
}

function drawCoin(coin) {
  ctx.beginPath();
  ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#ffc84a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fff0a8";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(coin.x, coin.y, coin.radius * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = "#e89625";
  ctx.fill();
}

function draw() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 12 * state.shake, (Math.random() - 0.5) * 12 * state.shake);
  }
  drawRoad(width, height);
  for (const car of cars) drawCar(car);
  for (const coin of coins) drawCoin(coin);
  drawCar(player, true);

  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2);
    ctx.fillStyle = "#ffb24a";
    ctx.fillRect(particle.x, particle.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function loop(time) {
  if (!state.running) {
    draw();
    return;
  }
  const dt = Math.min(0.032, (time - state.lastTime) / 1000);
  state.lastTime = time;
  update(dt);
  draw();
  if (state.running) requestAnimationFrame(loop);
  else draw();
}

function steer(clientX) {
  if (!state.running) return;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  player.targetX = nearestLaneCenter(x, rect.width);
}

function setBraking(braking) {
  state.braking = braking && state.running;
  brakeButton.classList.toggle("braking", state.braking);
  brakeButton.setAttribute("aria-pressed", String(state.braking));
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  steer(event.clientX);
});
canvas.addEventListener("pointermove", (event) => {
  if (event.buttons || event.pointerType === "touch") steer(event.clientX);
});
brakeButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  brakeButton.setPointerCapture(event.pointerId);
  setBraking(true);
});
brakeButton.addEventListener("pointerup", () => setBraking(false));
brakeButton.addEventListener("pointercancel", () => setBraking(false));
brakeButton.addEventListener("lostpointercapture", () => setBraking(false));
window.addEventListener("blur", () => setBraking(false));

document.getElementById("startButton").addEventListener("click", reset);
document.getElementById("driveFastCard").addEventListener("click", () => {
  homeScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
});
document.getElementById("homeButton").addEventListener("click", () => {
  startScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
document.getElementById("garageButton").addEventListener("click", () => {
  gameOverScreen.classList.add("hidden");
  startScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
document.getElementById("previousCar").addEventListener("click", () => {
  previewCarIndex = (previewCarIndex - 1 + vehicles.length) % vehicles.length;
  renderGarage();
});
document.getElementById("nextCar").addEventListener("click", () => {
  previewCarIndex = (previewCarIndex + 1) % vehicles.length;
  renderGarage();
});
carActionButton.addEventListener("click", () => {
  const vehicle = vehicles[previewCarIndex];
  if (!unlockedCars.has(vehicle.id)) {
    if (state.coins < vehicle.price) return;
    changePitCoins(-vehicle.price);
    unlockedCars.add(vehicle.id);
    saveUnlockedCars();
  }
  selectedCarId = vehicle.id;
  localStorage.setItem("nightDriverSelectedCar", selectedCarId);
  player.vehicle = vehicle;
  renderGarage();
});
window.addEventListener("resize", resize);

resize();
draw();
updateGameScrollButtons();

const tetrisScreen = document.getElementById("tetrisScreen");
const tetrisCanvas = document.getElementById("tetrisCanvas");
const tetrisCtx = tetrisCanvas.getContext("2d");
const tetrisScoreEl = document.getElementById("tetrisScore");
const tetrisLinesEl = document.getElementById("tetrisLines");
const tetrisGameOver = document.getElementById("tetrisGameOver");
const tetrisFinalScore = document.getElementById("tetrisFinalScore");

const TETRIS_COLS = 10;
const TETRIS_ROWS = 20;
const tetrominoes = [
  { name: "I", color: "#50b9d0", cells: [[0,1],[1,1],[2,1],[3,1]] },
  { name: "J", color: "#6d82d8", cells: [[0,0],[0,1],[1,1],[2,1]] },
  { name: "L", color: "#f7a34b", cells: [[2,0],[0,1],[1,1],[2,1]] },
  { name: "O", color: "#ffc84a", cells: [[1,0],[2,0],[1,1],[2,1]] },
  { name: "S", color: "#55c78a", cells: [[1,0],[2,0],[0,1],[1,1]] },
  { name: "T", color: "#b47bd8", cells: [[1,0],[0,1],[1,1],[2,1]] },
  { name: "Z", color: "#ef5b67", cells: [[0,0],[1,0],[1,1],[2,1]] },
];

let tetrisBoard = [];
let tetrisPiece = null;
let tetrisScore = 0;
let tetrisLines = 0;
let tetrisRunning = false;
let tetrisLastTime = 0;
let tetrisDropTimer = 0;
let tetrisAnimationId = 0;

function resizeTetris() {
  const rect = tetrisCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  tetrisCanvas.width = Math.round(rect.width * dpr);
  tetrisCanvas.height = Math.round(rect.height * dpr);
  tetrisCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawTetris();
}

function emptyTetrisBoard() {
  return Array.from({ length: TETRIS_ROWS }, () =>
    Array(TETRIS_COLS).fill(null),
  );
}

function randomTetromino() {
  const base = tetrominoes[Math.floor(Math.random() * tetrominoes.length)];
  return {
    color: base.color,
    cells: base.cells.map((cell) => [...cell]),
    x: 3,
    y: -1,
  };
}

function canPlace(piece, offsetX = 0, offsetY = 0, rotatedCells = null) {
  const cells = rotatedCells || piece.cells;
  return cells.every(([cellX, cellY]) => {
    const x = piece.x + cellX + offsetX;
    const y = piece.y + cellY + offsetY;
    return x >= 0 && x < TETRIS_COLS &&
      y < TETRIS_ROWS &&
      (y < 0 || !tetrisBoard[y][x]);
  });
}

function rotateCells(cells) {
  return cells.map(([x, y]) => [3 - y, x]);
}

function moveTetris(offsetX, offsetY) {
  if (!tetrisRunning || !tetrisPiece) return;
  if (canPlace(tetrisPiece, offsetX, offsetY)) {
    tetrisPiece.x += offsetX;
    tetrisPiece.y += offsetY;
    playSound("move");
  } else if (offsetY > 0) {
    lockTetrisPiece();
  }
  drawTetris();
}

function rotateTetris() {
  if (!tetrisRunning || !tetrisPiece) return;
  const rotated = rotateCells(tetrisPiece.cells);
  for (const kick of [0, -1, 1, -2, 2]) {
    if (canPlace(tetrisPiece, kick, 0, rotated)) {
      tetrisPiece.cells = rotated;
      tetrisPiece.x += kick;
      playSound("rotate");
      break;
    }
  }
  drawTetris();
}

function lockTetrisPiece() {
  let aboveTop = false;
  for (const [cellX, cellY] of tetrisPiece.cells) {
    const x = tetrisPiece.x + cellX;
    const y = tetrisPiece.y + cellY;
    if (y < 0) aboveTop = true;
    else tetrisBoard[y][x] = tetrisPiece.color;
  }

  if (aboveTop) {
    endTetris();
    return;
  }

  let cleared = 0;
  tetrisBoard = tetrisBoard.filter((row) => {
    if (row.every(Boolean)) {
      cleared++;
      return false;
    }
    return true;
  });
  while (tetrisBoard.length < TETRIS_ROWS) {
    tetrisBoard.unshift(Array(TETRIS_COLS).fill(null));
  }
  if (cleared) {
    tetrisLines += cleared;
    tetrisScore += [0, 100, 300, 500, 800][cleared] || 800;
    playSound("clear");
  } else {
    tetrisScore += 1;
    playSound("place");
  }
  tetrisScoreEl.textContent = tetrisScore;
  tetrisLinesEl.textContent = tetrisLines;

  tetrisPiece = randomTetromino();
  if (!canPlace(tetrisPiece)) endTetris();
}

function endTetris() {
  tetrisRunning = false;
  playSound("lose");
  cancelAnimationFrame(tetrisAnimationId);
  tetrisFinalScore.textContent = tetrisScore;
  tetrisGameOver.classList.remove("hidden");
  drawTetris();
}

function startTetris() {
  cancelAnimationFrame(tetrisAnimationId);
  playSound("start");
  tetrisBoard = emptyTetrisBoard();
  tetrisPiece = randomTetromino();
  tetrisScore = 0;
  tetrisLines = 0;
  tetrisDropTimer = 0;
  tetrisLastTime = performance.now();
  tetrisRunning = true;
  tetrisScoreEl.textContent = "0";
  tetrisLinesEl.textContent = "0";
  tetrisGameOver.classList.add("hidden");
  tetrisScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  resizeTetris();
  tetrisAnimationId = requestAnimationFrame(tetrisLoop);
}

function tetrisLoop(time) {
  if (!tetrisRunning) return;
  const dt = Math.min(0.05, (time - tetrisLastTime) / 1000);
  tetrisLastTime = time;
  tetrisDropTimer += dt;
  const dropDelay = Math.max(0.12, 0.75 - tetrisLines * 0.018);
  if (tetrisDropTimer >= dropDelay) {
    tetrisDropTimer = 0;
    moveTetris(0, 1);
  }
  tetrisAnimationId = requestAnimationFrame(tetrisLoop);
}

function drawTetris() {
  const width = tetrisCanvas.clientWidth;
  const height = tetrisCanvas.clientHeight;
  if (!width || !height) return;
  const cell = Math.min(width / TETRIS_COLS, height / TETRIS_ROWS);
  const boardWidth = cell * TETRIS_COLS;
  const boardHeight = cell * TETRIS_ROWS;
  const offsetX = (width - boardWidth) / 2;
  const offsetY = (height - boardHeight) / 2;

  tetrisCtx.fillStyle = "#111722";
  tetrisCtx.fillRect(0, 0, width, height);
  tetrisCtx.strokeStyle = "rgba(255,255,255,0.035)";
  tetrisCtx.lineWidth = 1;
  for (let y = 0; y <= TETRIS_ROWS; y++) {
    tetrisCtx.beginPath();
    tetrisCtx.moveTo(offsetX, offsetY + y * cell);
    tetrisCtx.lineTo(offsetX + boardWidth, offsetY + y * cell);
    tetrisCtx.stroke();
  }
  for (let x = 0; x <= TETRIS_COLS; x++) {
    tetrisCtx.beginPath();
    tetrisCtx.moveTo(offsetX + x * cell, offsetY);
    tetrisCtx.lineTo(offsetX + x * cell, offsetY + boardHeight);
    tetrisCtx.stroke();
  }

  function drawCell(x, y, color) {
    if (y < 0) return;
    const gap = Math.max(1, cell * 0.08);
    tetrisCtx.fillStyle = color;
    tetrisCtx.fillRect(
      offsetX + x * cell + gap,
      offsetY + y * cell + gap,
      cell - gap * 2,
      cell - gap * 2,
    );
    tetrisCtx.fillStyle = "rgba(255,255,255,0.18)";
    tetrisCtx.fillRect(
      offsetX + x * cell + gap,
      offsetY + y * cell + gap,
      cell - gap * 2,
      Math.max(2, gap),
    );
  }

  for (let y = 0; y < TETRIS_ROWS; y++) {
    for (let x = 0; x < TETRIS_COLS; x++) {
      if (tetrisBoard[y][x]) drawCell(x, y, tetrisBoard[y][x]);
    }
  }
  if (tetrisPiece) {
    for (const [x, y] of tetrisPiece.cells) {
      drawCell(tetrisPiece.x + x, tetrisPiece.y + y, tetrisPiece.color);
    }
  }
}

document.getElementById("tetrisCard").addEventListener("click", startTetris);
document.getElementById("tetrisHomeButton").addEventListener("click", () => {
  tetrisRunning = false;
  cancelAnimationFrame(tetrisAnimationId);
  tetrisScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
document.getElementById("tetrisReplay").addEventListener("click", startTetris);
document.getElementById("tetrisLeft").addEventListener("click", () => moveTetris(-1, 0));
document.getElementById("tetrisRight").addEventListener("click", () => moveTetris(1, 0));
document.getElementById("tetrisRotate").addEventListener("click", rotateTetris);
document.getElementById("tetrisDown").addEventListener("click", () => moveTetris(0, 1));

window.addEventListener("keydown", (event) => {
  if (tetrisScreen.classList.contains("hidden")) return;
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(event.key)) {
    event.preventDefault();
  }
  if (event.key === "ArrowLeft") moveTetris(-1, 0);
  if (event.key === "ArrowRight") moveTetris(1, 0);
  if (event.key === "ArrowDown") moveTetris(0, 1);
  if (event.key === "ArrowUp" || event.key === " ") rotateTetris();
});

const blockBlastScreen = document.getElementById("blockBlastScreen");
const blockBlastCanvas = document.getElementById("blockBlastCanvas");
const blockBlastCtx = blockBlastCanvas.getContext("2d");
const blockBlastScoreEl = document.getElementById("blockBlastScore");
const blockBlastBestEl = document.getElementById("blockBlastBest");
const blockBlastLinesEl = document.getElementById("blockBlastLines");
const blockBlastGameOver = document.getElementById("blockBlastGameOver");
const blockBlastFinalScore = document.getElementById("blockBlastFinalScore");

const BLOCK_BLAST_SIZE = 10;
const blockBlastColors = ["#65d8c2", "#ffc84a", "#ff718f", "#8d79e8", "#65a8ff", "#ff9860"];
const blockBlastShapes = [
  [[0, 0]],
  [[0, 0], [1, 0]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
];
let blockBlastBoard = [];
let blockBlastHand = [];
let blockBlastScore = 0;
let blockBlastLines = 0;
let blockBlastBest = Math.max(0, Number(localStorage.getItem("blockBlastBest")) || 0);
let blockBlastRunning = false;
let blockBlastAnimationId = 0;
let blockBlastLastTime = 0;
let blockBlastDrag = null;
let blockBlastPointer = null;
let blockBlastClearing = null;
let blockBlastParticles = [];
let blockBlastCombo = null;

function emptyBlockBlastBoard() {
  return Array.from({ length: BLOCK_BLAST_SIZE }, () =>
    Array(BLOCK_BLAST_SIZE).fill(null),
  );
}

function randomBlockBlastPiece() {
  const cells = blockBlastShapes[Math.floor(Math.random() * blockBlastShapes.length)];
  return {
    cells: cells.map(([x, y]) => [x, y]),
    color: blockBlastColors[Math.floor(Math.random() * blockBlastColors.length)],
  };
}

function blockBlastLayout() {
  const width = blockBlastCanvas.clientWidth;
  const height = blockBlastCanvas.clientHeight;
  const cell = Math.max(1, Math.min((width - 28) / BLOCK_BLAST_SIZE, (height - 170) / BLOCK_BLAST_SIZE));
  const boardSize = cell * BLOCK_BLAST_SIZE;
  const boardX = (width - boardSize) / 2;
  const boardY = 30;
  return {
    width,
    height,
    cell,
    boardSize,
    boardX,
    boardY,
    trayY: boardY + boardSize + 24,
  };
}

function resizeBlockBlast() {
  const rect = blockBlastCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  blockBlastCanvas.width = Math.round(rect.width * dpr);
  blockBlastCanvas.height = Math.round(rect.height * dpr);
  blockBlastCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBlockBlast();
}

function canPlaceBlockBlast(piece, startX, startY) {
  return piece.cells.every(([x, y]) => {
    const boardX = startX + x;
    const boardY = startY + y;
    return boardX >= 0 && boardX < BLOCK_BLAST_SIZE &&
      boardY >= 0 && boardY < BLOCK_BLAST_SIZE &&
      !blockBlastBoard[boardY][boardX];
  });
}

function updateBlockBlastHud() {
  if (blockBlastScore > blockBlastBest) {
    blockBlastBest = blockBlastScore;
    localStorage.setItem("blockBlastBest", String(blockBlastBest));
  }
  blockBlastScoreEl.textContent = blockBlastScore;
  blockBlastBestEl.textContent = blockBlastBest;
  blockBlastLinesEl.textContent = blockBlastLines;
}

function refillBlockBlastHand() {
  blockBlastHand = [randomBlockBlastPiece(), randomBlockBlastPiece(), randomBlockBlastPiece()];
}

function blockBlastHasMoves() {
  for (const piece of blockBlastHand) {
    if (!piece) continue;
    for (let y = 0; y < BLOCK_BLAST_SIZE; y++) {
      for (let x = 0; x < BLOCK_BLAST_SIZE; x++) {
        if (canPlaceBlockBlast(piece, x, y)) return true;
      }
    }
  }
  return false;
}

function endBlockBlast() {
  blockBlastRunning = false;
  playSound("lose");
  cancelAnimationFrame(blockBlastAnimationId);
  blockBlastFinalScore.textContent = blockBlastScore;
  blockBlastGameOver.classList.remove("hidden");
  drawBlockBlast();
}

function finishBlockBlastPlacement() {
  if (blockBlastHand.every((piece) => !piece)) refillBlockBlastHand();
  if (!blockBlastHasMoves()) endBlockBlast();
}

function addBlockBlastParticles(cell, layout, now) {
  const centerX = layout.boardX + (cell.x + 0.5) * layout.cell;
  const centerY = layout.boardY + (cell.y + 0.5) * layout.cell;
  for (let i = 0; i < 4; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 150;
    blockBlastParticles.push({
      x: centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      size: 2 + Math.random() * 4,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 12,
      age: 0,
      lifetime: 0.35 + Math.random() * 0.35,
      color: cell.color,
      startedAt: now,
    });
  }
}

function placeBlockBlastPiece(startX, startY) {
  if (!blockBlastDrag) return;
  const { piece, handIndex } = blockBlastDrag;
  if (!canPlaceBlockBlast(piece, startX, startY)) return;

  for (const [x, y] of piece.cells) {
    blockBlastBoard[startY + y][startX + x] = piece.color;
  }
  blockBlastHand[handIndex] = null;
  blockBlastScore += piece.cells.length * 10;

  const fullRows = blockBlastBoard
    .map((row, y) => row.every(Boolean) ? y : -1)
    .filter((y) => y >= 0);
  const fullColumns = Array.from({ length: BLOCK_BLAST_SIZE }, (_, x) => x)
    .filter((x) => blockBlastBoard.every((row) => row[x]));
  const clearingCells = new Map();
  for (const y of fullRows) {
    for (let x = 0; x < BLOCK_BLAST_SIZE; x++) {
      clearingCells.set(`${x},${y}`, { x, y, color: blockBlastBoard[y][x] });
    }
  }
  for (const x of fullColumns) {
    for (let y = 0; y < BLOCK_BLAST_SIZE; y++) {
      clearingCells.set(`${x},${y}`, { x, y, color: blockBlastBoard[y][x] });
    }
  }

  const clearedLineCount = fullRows.length + fullColumns.length;
  if (clearedLineCount) {
    playSound("clear");
    blockBlastLines += clearedLineCount;
    blockBlastScore += clearedLineCount * clearedLineCount * 100;
    const layout = blockBlastLayout();
    const now = performance.now();
    const cells = [...clearingCells.values()].map((cell) => ({
      ...cell,
      delay: (Math.abs(cell.x - 4.5) + Math.abs(cell.y - 4.5)) * 7,
    }));
    for (const cell of cells) addBlockBlastParticles(cell, layout, now);
    blockBlastClearing = { cells, startedAt: now, duration: 300 };
    blockBlastCombo = {
      text: clearedLineCount > 1 ? `${clearedLineCount} LINES!` : "LINE CLEAR!",
      startedAt: now,
    };
  } else {
    playSound("place");
    finishBlockBlastPlacement();
  }
  updateBlockBlastHud();
}

function startBlockBlast() {
  cancelAnimationFrame(blockBlastAnimationId);
  playSound("start");
  blockBlastBoard = emptyBlockBlastBoard();
  refillBlockBlastHand();
  blockBlastScore = 0;
  blockBlastLines = 0;
  blockBlastDrag = null;
  blockBlastPointer = null;
  blockBlastClearing = null;
  blockBlastParticles = [];
  blockBlastCombo = null;
  blockBlastRunning = true;
  blockBlastLastTime = performance.now();
  updateBlockBlastHud();
  blockBlastGameOver.classList.add("hidden");
  blockBlastScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  void blockBlastCanvas.offsetHeight;
  resizeBlockBlast();
  blockBlastAnimationId = requestAnimationFrame(blockBlastLoop);
}

function blockBlastLoop(time) {
  if (!blockBlastRunning) return;
  const dt = Math.min(0.05, (time - blockBlastLastTime) / 1000);
  blockBlastLastTime = time;
  for (const particle of blockBlastParticles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.vx *= Math.exp(-1.6 * dt);
    particle.angle += particle.spin * dt;
  }
  blockBlastParticles = blockBlastParticles.filter((particle) => particle.age < particle.lifetime);

  if (blockBlastClearing) {
    const elapsed = time - blockBlastClearing.startedAt;
    if (elapsed >= blockBlastClearing.duration + 75) {
      for (const cell of blockBlastClearing.cells) {
        blockBlastBoard[cell.y][cell.x] = null;
      }
      blockBlastClearing = null;
      finishBlockBlastPlacement();
    }
  }
  drawBlockBlast(time);
  if (blockBlastRunning) blockBlastAnimationId = requestAnimationFrame(blockBlastLoop);
}

function drawBlockBlastCell(x, y, color, size, alpha = 1, scale = 1) {
  const gap = Math.max(1.5, size * 0.09);
  const inset = (size - size * scale) / 2;
  const left = x + gap + inset;
  const top = y + gap + inset;
  const side = Math.max(0, size - gap * 2 - inset * 2);
  blockBlastCtx.save();
  blockBlastCtx.globalAlpha = alpha;
  blockBlastCtx.fillStyle = color;
  blockBlastCtx.shadowColor = color;
  blockBlastCtx.shadowBlur = Math.min(12, size * 0.24);
  blockBlastCtx.beginPath();
  blockBlastCtx.roundRect(left, top, side, side, Math.min(6, side * 0.22));
  blockBlastCtx.fill();
  blockBlastCtx.shadowBlur = 0;
  blockBlastCtx.fillStyle = "rgba(255,255,255,0.2)";
  blockBlastCtx.beginPath();
  blockBlastCtx.roundRect(left + side * 0.12, top + side * 0.1, side * 0.76, Math.max(1, side * 0.13), 3);
  blockBlastCtx.fill();
  blockBlastCtx.restore();
}

function blockBlastDragPosition(layout) {
  if (!blockBlastDrag || !blockBlastPointer) return null;
  const { piece } = blockBlastDrag;
  const maxX = Math.max(...piece.cells.map(([x]) => x));
  const maxY = Math.max(...piece.cells.map(([, y]) => y));
  const anchorX = Math.floor(maxX / 2);
  const anchorY = Math.floor(maxY / 2);
  const startX = Math.floor((blockBlastPointer.x - layout.boardX) / layout.cell) - anchorX;
  const startY = Math.floor((blockBlastPointer.y - layout.boardY) / layout.cell) - anchorY;
  return { startX, startY, valid: canPlaceBlockBlast(piece, startX, startY) };
}

function drawBlockBlast(time = performance.now()) {
  const layout = blockBlastLayout();
  const { width, height, cell, boardX, boardY, trayY } = layout;
  if (!width || !height) return;

  const background = blockBlastCtx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#17182a");
  background.addColorStop(1, "#101321");
  blockBlastCtx.fillStyle = background;
  blockBlastCtx.fillRect(0, 0, width, height);
  blockBlastCtx.fillStyle = "rgba(255,255,255,0.62)";
  blockBlastCtx.font = "800 10px system-ui, sans-serif";
  blockBlastCtx.textAlign = "center";
  blockBlastCtx.fillText("DRAG SHAPES · FILL A ROW OR COLUMN", width / 2, 18);

  blockBlastCtx.fillStyle = "#1b1d30";
  blockBlastCtx.beginPath();
  blockBlastCtx.roundRect(boardX - 5, boardY - 5, cell * BLOCK_BLAST_SIZE + 10, cell * BLOCK_BLAST_SIZE + 10, 14);
  blockBlastCtx.fill();
  const clearingPositions = new Set(
    blockBlastClearing?.cells.map(({ x, y }) => `${x},${y}`) || [],
  );
  for (let y = 0; y < BLOCK_BLAST_SIZE; y++) {
    for (let x = 0; x < BLOCK_BLAST_SIZE; x++) {
      const left = boardX + x * cell;
      const top = boardY + y * cell;
      blockBlastCtx.fillStyle = (x + y) % 2 === 0 ? "#272a40" : "#23263a";
      blockBlastCtx.beginPath();
      blockBlastCtx.roundRect(left + 1, top + 1, cell - 2, cell - 2, Math.min(5, cell * 0.16));
      blockBlastCtx.fill();
      if (blockBlastBoard[y][x] && !clearingPositions.has(`${x},${y}`)) {
        drawBlockBlastCell(left, top, blockBlastBoard[y][x], cell);
      }
    }
  }

  if (blockBlastClearing) {
    const elapsed = time - blockBlastClearing.startedAt;
    const flash = Math.max(0, 1 - elapsed / 260);
    blockBlastCtx.fillStyle = `rgba(191,169,255,${flash * 0.12})`;
    blockBlastCtx.fillRect(boardX, boardY, cell * BLOCK_BLAST_SIZE, cell * BLOCK_BLAST_SIZE);
    for (const clearingCell of blockBlastClearing.cells) {
      const progress = Math.max(0, Math.min(1, (elapsed - clearingCell.delay) / blockBlastClearing.duration));
      const eased = 1 - (1 - progress) ** 3;
      const scale = 1 + Math.sin(progress * Math.PI) * 0.2 - eased * 0.82;
      const alpha = 1 - eased;
      const left = boardX + clearingCell.x * cell;
      const top = boardY + clearingCell.y * cell;
      drawBlockBlastCell(left, top, clearingCell.color, cell, alpha, scale);
      if (progress < 0.72) {
        blockBlastCtx.strokeStyle = `rgba(255,255,255,${(1 - progress / 0.72) * 0.65})`;
        blockBlastCtx.lineWidth = Math.max(1, cell * 0.035);
        blockBlastCtx.beginPath();
        blockBlastCtx.arc(left + cell / 2, top + cell / 2, cell * (0.18 + progress * 0.35), 0, Math.PI * 2);
        blockBlastCtx.stroke();
      }
    }
  }

  const slotTop = trayY + 18;
  const slotHeight = Math.max(0, height - slotTop - 8);
  const slotWidth = width / 3;
  blockBlastCtx.fillStyle = "rgba(255,255,255,0.58)";
  blockBlastCtx.font = "800 9px system-ui, sans-serif";
  blockBlastCtx.textAlign = "center";
  blockBlastCtx.fillText("YOUR BLOCKS", width / 2, trayY + 10);
  blockBlastHand.forEach((piece, index) => {
    const slotX = index * slotWidth;
    blockBlastCtx.fillStyle = blockBlastDrag?.handIndex === index
      ? "rgba(112,103,211,0.26)"
      : "rgba(255,255,255,0.035)";
    blockBlastCtx.beginPath();
    blockBlastCtx.roundRect(slotX + 5, slotTop, slotWidth - 10, slotHeight, 12);
    blockBlastCtx.fill();
    if (!piece) return;

    const maxX = Math.max(...piece.cells.map(([x]) => x));
    const maxY = Math.max(...piece.cells.map(([, y]) => y));
    const miniCell = Math.max(1, Math.min(22, (slotWidth - 34) / (maxX + 1), (slotHeight - 16) / (maxY + 1)));
    const shapeWidth = (maxX + 1) * miniCell;
    const shapeHeight = (maxY + 1) * miniCell;
    const originX = slotX + (slotWidth - shapeWidth) / 2;
    const originY = slotTop + (slotHeight - shapeHeight) / 2;
    if (blockBlastDrag?.handIndex !== index) {
      for (const [x, y] of piece.cells) {
        drawBlockBlastCell(originX + x * miniCell, originY + y * miniCell, piece.color, miniCell);
      }
    }
  });

  const dragPosition = blockBlastDragPosition(layout);
  if (dragPosition && blockBlastPointer.y < trayY) {
    const { piece } = blockBlastDrag;
    for (const [x, y] of piece.cells) {
      const drawX = boardX + (dragPosition.startX + x) * cell;
      const drawY = boardY + (dragPosition.startY + y) * cell;
      drawBlockBlastCell(drawX, drawY, dragPosition.valid ? piece.color : "#ff5268", cell, 0.58, 0.92);
    }
  }

  for (const particle of blockBlastParticles) {
    const alpha = 1 - particle.age / particle.lifetime;
    blockBlastCtx.save();
    blockBlastCtx.globalAlpha = alpha;
    blockBlastCtx.translate(particle.x, particle.y);
    blockBlastCtx.rotate(particle.angle);
    blockBlastCtx.fillStyle = particle.color;
    blockBlastCtx.shadowColor = particle.color;
    blockBlastCtx.shadowBlur = 8;
    blockBlastCtx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.8);
    blockBlastCtx.restore();
  }

  if (blockBlastCombo) {
    const age = time - blockBlastCombo.startedAt;
    if (age < 850) {
      const fade = Math.max(0, 1 - age / 850);
      blockBlastCtx.save();
      blockBlastCtx.globalAlpha = fade;
      blockBlastCtx.fillStyle = "#fff4a8";
      blockBlastCtx.shadowColor = "#8f70ff";
      blockBlastCtx.shadowBlur = 18;
      blockBlastCtx.font = `1000 ${Math.round(20 + (1 - fade) * 9)}px system-ui, sans-serif`;
      blockBlastCtx.textAlign = "center";
      blockBlastCtx.fillText(blockBlastCombo.text, width / 2, boardY + cell * 5 + 7);
      blockBlastCtx.restore();
    } else {
      blockBlastCombo = null;
    }
  }
}

function blockBlastPointerPosition(event) {
  const rect = blockBlastCanvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

blockBlastCanvas.addEventListener("pointerdown", (event) => {
  if (!blockBlastRunning || blockBlastClearing) return;
  const point = blockBlastPointerPosition(event);
  const layout = blockBlastLayout();
  if (point.y < layout.trayY) return;
  const handIndex = Math.floor(point.x / (layout.width / 3));
  const piece = blockBlastHand[handIndex];
  if (!piece) return;
  blockBlastDrag = { piece, handIndex };
  blockBlastPointer = point;
  blockBlastCanvas.setPointerCapture(event.pointerId);
  event.preventDefault();
});

blockBlastCanvas.addEventListener("pointermove", (event) => {
  if (!blockBlastDrag) return;
  blockBlastPointer = blockBlastPointerPosition(event);
});

blockBlastCanvas.addEventListener("pointerup", (event) => {
  if (!blockBlastDrag) return;
  blockBlastPointer = blockBlastPointerPosition(event);
  const position = blockBlastDragPosition(blockBlastLayout());
  if (position && blockBlastPointer.y < blockBlastLayout().trayY) {
    placeBlockBlastPiece(position.startX, position.startY);
  }
  blockBlastDrag = null;
  blockBlastPointer = null;
  drawBlockBlast();
});

blockBlastCanvas.addEventListener("pointercancel", () => {
  blockBlastDrag = null;
  blockBlastPointer = null;
});

document.getElementById("blockBlastCard").addEventListener("click", startBlockBlast);
document.getElementById("blockBlastReplay").addEventListener("click", startBlockBlast);
document.getElementById("blockBlastHomeButton").addEventListener("click", () => {
  blockBlastRunning = false;
  cancelAnimationFrame(blockBlastAnimationId);
  blockBlastScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
window.addEventListener("resize", () => {
  if (!blockBlastScreen.classList.contains("hidden")) resizeBlockBlast();
});

const snakeScreen = document.getElementById("snakeScreen");
const snakeCanvas = document.getElementById("snakeCanvas");
const snakeCtx = snakeCanvas.getContext("2d");
const snakeScoreEl = document.getElementById("snakeScore");
const snakeBestEl = document.getElementById("snakeBest");
const snakeGameOver = document.getElementById("snakeGameOver");
const snakeFinalScore = document.getElementById("snakeFinalScore");

const SNAKE_COLS = 20;
const SNAKE_ROWS = 20;
let snake = [];
let snakeFood = { x: 15, y: 10 };
let snakeDirection = { x: 1, y: 0 };
let snakeNextDirection = { x: 1, y: 0 };
let snakeScore = 0;
let snakeBest = Number(localStorage.getItem("classicSnakeBest") || 0);
let snakeRunning = false;
let snakeLastTime = 0;
let snakeMoveTimer = 0;
let snakeAnimationId = 0;
let snakeTouchStart = null;

snakeBestEl.textContent = snakeBest;

function resizeSnake() {
  const rect = snakeCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  snakeCanvas.width = Math.round(rect.width * dpr);
  snakeCanvas.height = Math.round(rect.height * dpr);
  snakeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSnake();
}

function placeSnakeFood() {
  const openCells = [];
  for (let y = 0; y < SNAKE_ROWS; y++) {
    for (let x = 0; x < SNAKE_COLS; x++) {
      if (!snake.some((segment) => segment.x === x && segment.y === y)) {
        openCells.push({ x, y });
      }
    }
  }
  snakeFood = openCells[Math.floor(Math.random() * openCells.length)] || { x: 0, y: 0 };
}

function startSnake() {
  cancelAnimationFrame(snakeAnimationId);
  playSound("start");
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  snakeDirection = { x: 1, y: 0 };
  snakeNextDirection = { x: 1, y: 0 };
  snakeScore = 0;
  snakeMoveTimer = 0;
  snakeLastTime = performance.now();
  snakeRunning = true;
  placeSnakeFood();
  snakeScoreEl.textContent = "0";
  snakeGameOver.classList.add("hidden");
  snakeScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  resizeSnake();
  snakeAnimationId = requestAnimationFrame(snakeLoop);
}

function setSnakeDirection(direction) {
  if (!snakeRunning) return;
  if (direction.x === -snakeNextDirection.x && direction.y === -snakeNextDirection.y) return;
  snakeNextDirection = direction;
}

function moveSnake() {
  snakeDirection = snakeNextDirection;
  const head = snake[0];
  const nextHead = {
    x: head.x + snakeDirection.x,
    y: head.y + snakeDirection.y,
  };

  const hitWall =
    nextHead.x < 0 ||
    nextHead.x >= SNAKE_COLS ||
    nextHead.y < 0 ||
    nextHead.y >= SNAKE_ROWS;
  const hitSelf = snake.some((segment) =>
    segment.x === nextHead.x && segment.y === nextHead.y
  );

  if (hitWall || hitSelf) {
    endSnake();
    return;
  }

  snake.unshift(nextHead);
  if (nextHead.x === snakeFood.x && nextHead.y === snakeFood.y) {
    playSound("coin");
    snakeScore += 10;
    snakeScoreEl.textContent = snakeScore;
    placeSnakeFood();
  } else {
    snake.pop();
  }
}

function endSnake() {
  snakeRunning = false;
  playSound("lose");
  cancelAnimationFrame(snakeAnimationId);
  if (snakeScore > snakeBest) {
    snakeBest = snakeScore;
    localStorage.setItem("classicSnakeBest", String(snakeBest));
  }
  snakeBestEl.textContent = snakeBest;
  snakeFinalScore.textContent = snakeScore;
  snakeGameOver.classList.remove("hidden");
  drawSnake();
}

function snakeLoop(time) {
  if (!snakeRunning) return;
  const dt = Math.min(0.05, (time - snakeLastTime) / 1000);
  snakeLastTime = time;
  snakeMoveTimer += dt;
  const moveDelay = Math.max(0.075, 0.14 - snakeScore * 0.001);
  if (snakeMoveTimer >= moveDelay) {
    snakeMoveTimer = 0;
    moveSnake();
  }
  drawSnake();
  if (snakeRunning) snakeAnimationId = requestAnimationFrame(snakeLoop);
}

function drawSnake() {
  const width = snakeCanvas.clientWidth;
  const height = snakeCanvas.clientHeight;
  if (!width || !height) return;
  const cell = Math.min(width / SNAKE_COLS, height / SNAKE_ROWS);
  const boardWidth = cell * SNAKE_COLS;
  const boardHeight = cell * SNAKE_ROWS;
  const offsetX = (width - boardWidth) / 2;
  const offsetY = (height - boardHeight) / 2;

  snakeCtx.fillStyle = "#111722";
  snakeCtx.fillRect(0, 0, width, height);
  snakeCtx.strokeStyle = "rgba(255,255,255,0.035)";
  snakeCtx.lineWidth = 1;
  for (let y = 0; y <= SNAKE_ROWS; y++) {
    snakeCtx.beginPath();
    snakeCtx.moveTo(offsetX, offsetY + y * cell);
    snakeCtx.lineTo(offsetX + boardWidth, offsetY + y * cell);
    snakeCtx.stroke();
  }
  for (let x = 0; x <= SNAKE_COLS; x++) {
    snakeCtx.beginPath();
    snakeCtx.moveTo(offsetX + x * cell, offsetY);
    snakeCtx.lineTo(offsetX + x * cell, offsetY + boardHeight);
    snakeCtx.stroke();
  }

  const foodSize = cell * 0.72;
  snakeCtx.fillStyle = "#ff4b31";
  snakeCtx.beginPath();
  snakeCtx.arc(
    offsetX + (snakeFood.x + 0.5) * cell,
    offsetY + (snakeFood.y + 0.5) * cell,
    foodSize / 2,
    0,
    Math.PI * 2,
  );
  snakeCtx.fill();

  for (let i = snake.length - 1; i >= 0; i--) {
    const segment = snake[i];
    const gap = cell * 0.09;
    snakeCtx.fillStyle = i === 0 ? "#dff7a6" : i % 2 === 0 ? "#90c95f" : "#78b94f";
    snakeCtx.beginPath();
    snakeCtx.roundRect(
      offsetX + segment.x * cell + gap,
      offsetY + segment.y * cell + gap,
      cell - gap * 2,
      cell - gap * 2,
      cell * 0.24,
    );
    snakeCtx.fill();

    if (i === 0) {
      snakeCtx.fillStyle = "#22331a";
      const eyeSize = Math.max(2, cell * 0.09);
      const headX = offsetX + (segment.x + 0.5) * cell;
      const headY = offsetY + (segment.y + 0.5) * cell;
      snakeCtx.beginPath();
      snakeCtx.arc(headX + snakeDirection.x * cell * 0.18 - snakeDirection.y * cell * 0.16,
        headY + snakeDirection.y * cell * 0.18 - snakeDirection.x * cell * 0.16,
        eyeSize, 0, Math.PI * 2);
      snakeCtx.arc(headX + snakeDirection.x * cell * 0.18 + snakeDirection.y * cell * 0.16,
        headY + snakeDirection.y * cell * 0.18 + snakeDirection.x * cell * 0.16,
        eyeSize, 0, Math.PI * 2);
      snakeCtx.fill();
    }
  }
}

document.getElementById("snakeCard").addEventListener("click", startSnake);
document.getElementById("snakeReplay").addEventListener("click", startSnake);
document.getElementById("snakeHomeButton").addEventListener("click", () => {
  snakeRunning = false;
  cancelAnimationFrame(snakeAnimationId);
  snakeScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});

document.getElementById("snakeUp").addEventListener("click", () =>
  setSnakeDirection({ x: 0, y: -1 }));
document.getElementById("snakeDown").addEventListener("click", () =>
  setSnakeDirection({ x: 0, y: 1 }));
document.getElementById("snakeLeft").addEventListener("click", () =>
  setSnakeDirection({ x: -1, y: 0 }));
document.getElementById("snakeRight").addEventListener("click", () =>
  setSnakeDirection({ x: 1, y: 0 }));

snakeCanvas.addEventListener("pointerdown", (event) => {
  snakeTouchStart = { x: event.clientX, y: event.clientY };
});
snakeCanvas.addEventListener("pointerup", (event) => {
  if (!snakeTouchStart) return;
  const dx = event.clientX - snakeTouchStart.x;
  const dy = event.clientY - snakeTouchStart.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    setSnakeDirection({ x: dx > 0 ? 1 : -1, y: 0 });
  } else {
    setSnakeDirection({ x: 0, y: dy > 0 ? 1 : -1 });
  }
  snakeTouchStart = null;
});

window.addEventListener("keydown", (event) => {
  if (snakeScreen.classList.contains("hidden")) return;
  const directions = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };
  if (directions[event.key]) {
    event.preventDefault();
    setSnakeDirection(directions[event.key]);
  }
});

window.addEventListener("resize", () => {
  if (!snakeScreen.classList.contains("hidden")) resizeSnake();
});

window.addEventListener("resize", resizeTetris);

const birdsScreen = document.getElementById("angryBirdsScreen");
const birdsCanvas = document.getElementById("birdsCanvas");
const birdsCtx = birdsCanvas.getContext("2d");
const birdsScoreEl = document.getElementById("birdsScore");
const birdsLevelEl = document.getElementById("birdsLevel");
const birdsLeftEl = document.getElementById("birdsLeft");
const birdsGameOver = document.getElementById("birdsGameOver");
const birdsFinalScore = document.getElementById("birdsFinalScore");
const birdsResultLabel = document.getElementById("birdsResultLabel");
const birdsReplayButton = document.getElementById("birdsReplay");
const birdsLevelSelect = document.getElementById("birdsLevelSelect");

const birdsLevels = [
  {
    blocks: [[0.68, 36, 18, 72], [0.82, 36, 18, 72], [0.75, 80, 82, 16], [0.75, 117, 18, 58]],
    pigs: [[0.75, 165, 19]],
  },
  {
    blocks: [[0.66, 36, 18, 72], [0.84, 36, 18, 72], [0.75, 80, 92, 16]],
    pigs: [[0.70, 107, 17], [0.80, 107, 17]],
  },
  {
    blocks: [
      [0.65, 36, 18, 72], [0.85, 36, 18, 72], [0.75, 80, 102, 16],
      [0.69, 115, 18, 54], [0.81, 115, 18, 54], [0.75, 150, 88, 14],
    ],
    pigs: [[0.75, 170, 17]],
  },
  {
    blocks: [
      [0.57, 30, 16, 60], [0.69, 30, 16, 60], [0.63, 66, 74, 14],
      [0.79, 30, 16, 60], [0.91, 30, 16, 60], [0.85, 66, 74, 14],
    ],
    pigs: [[0.63, 84, 16], [0.85, 84, 16]],
  },
  {
    blocks: [
      [0.64, 40, 18, 80], [0.76, 40, 18, 80], [0.88, 40, 18, 80],
      [0.76, 89, 116, 18], [0.70, 130, 18, 64], [0.82, 130, 18, 64],
      [0.76, 167, 94, 16],
    ],
    pigs: [[0.72, 188, 17], [0.80, 188, 17]],
  },
  {
    blocks: [
      [0.61, 36, 18, 72], [0.73, 36, 18, 72], [0.67, 80, 82, 16],
      [0.84, 36, 18, 72], [0.96, 36, 18, 72], [0.90, 80, 82, 16],
    ],
    pigs: [[0.67, 107, 17], [0.90, 107, 17]],
  },
  {
    blocks: [
      [0.60, 34, 18, 68], [0.72, 34, 18, 68], [0.66, 76, 78, 14],
      [0.81, 96, 16, 52], [0.91, 96, 16, 52], [0.86, 130, 70, 14],
    ],
    pigs: [[0.66, 102, 16], [0.86, 156, 17]],
  },
  {
    blocks: [
      [0.62, 38, 20, 76], [0.62, 108, 20, 64], [0.62, 148, 94, 14],
      [0.78, 38, 20, 76], [0.78, 108, 20, 64], [0.70, 178, 120, 16],
      [0.94, 38, 18, 76], [0.94, 108, 18, 64],
    ],
    pigs: [[0.70, 200, 17], [0.94, 128, 17]],
  },
  {
    blocks: [
      [0.58, 32, 18, 64], [0.70, 32, 18, 64], [0.64, 72, 82, 14],
      [0.82, 32, 18, 64], [0.94, 32, 18, 64], [0.88, 72, 82, 14],
      [0.76, 112, 18, 68], [0.76, 152, 112, 16],
    ],
    pigs: [[0.64, 98, 17], [0.88, 98, 17], [0.76, 178, 17]],
  },
  {
    blocks: [
      [0.58, 38, 18, 76], [0.70, 38, 18, 76], [0.64, 84, 86, 16],
      [0.82, 38, 18, 76], [0.94, 38, 18, 76], [0.88, 84, 86, 16],
      [0.70, 122, 18, 58], [0.82, 122, 18, 58], [0.76, 158, 82, 16],
    ],
    pigs: [[0.64, 110, 17], [0.88, 110, 17], [0.76, 184, 17]],
  },
  {
    blocks: [
      [0.60, 30, 18, 60], [0.60, 82, 18, 44], [0.60, 112, 84, 14],
      [0.77, 30, 18, 60], [0.77, 82, 18, 44], [0.77, 112, 84, 14],
      [0.94, 30, 18, 60], [0.94, 82, 18, 44],
      [0.68, 150, 18, 64], [0.86, 150, 18, 64], [0.77, 190, 94, 16],
    ],
    pigs: [[0.60, 136, 16], [0.77, 136, 16], [0.77, 216, 17]],
  },
  {
    blocks: [
      [0.62, 32, 18, 64], [0.74, 32, 18, 64], [0.68, 74, 84, 14],
      [0.86, 32, 18, 64], [0.98, 32, 18, 64], [0.92, 74, 84, 14],
      [0.80, 116, 18, 68], [0.80, 158, 106, 16],
    ],
    pigs: [[0.68, 100, 16], [0.92, 100, 16], [0.80, 184, 17]],
  },
  {
    blocks: [
      [0.56, 34, 16, 68], [0.56, 112, 16, 52], [0.56, 144, 70, 14],
      [0.68, 34, 16, 68], [0.68, 112, 16, 52],
      [0.80, 34, 16, 68], [0.80, 112, 16, 52],
      [0.92, 34, 16, 68], [0.92, 112, 16, 52], [0.86, 144, 76, 14],
    ],
    pigs: [[0.56, 168, 16], [0.74, 138, 16], [0.92, 168, 16]],
  },
  {
    blocks: [
      [0.58, 38, 18, 76], [0.58, 118, 18, 58], [0.58, 154, 82, 14],
      [0.72, 38, 18, 76], [0.72, 118, 18, 58],
      [0.86, 38, 18, 76], [0.86, 118, 18, 58],
      [0.72, 196, 116, 16],
    ],
    pigs: [[0.58, 178, 16], [0.72, 222, 17], [0.86, 178, 16]],
  },
  {
    blocks: [
      [0.55, 32, 18, 64], [0.55, 92, 18, 44], [0.55, 122, 78, 14],
      [0.66, 32, 18, 64], [0.66, 92, 18, 44],
      [0.77, 32, 18, 64], [0.77, 92, 18, 44],
      [0.88, 32, 18, 64], [0.88, 92, 18, 44], [0.88, 122, 78, 14],
      [0.72, 164, 18, 54], [0.72, 205, 108, 16],
    ],
    pigs: [[0.55, 146, 16], [0.88, 146, 16], [0.72, 231, 18]],
  },
];

let birdsRunning = false;
let birdsAnimationId = 0;
let birdsLastTime = 0;
let birdsScore = 0;
let birdsLeft = 3;
let birdsWaiting = 0;
let bird = null;
let birdsBlocks = [];
let birdsPigs = [];
let birdsDragging = false;
let birdsAnchor = { x: 115, y: 0 };
let birdsMaxPull = 96;
let birdsLevelIndex = 0;
let birdsWon = false;

function resizeBirds() {
  const rect = birdsCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  birdsCanvas.width = Math.round(rect.width * dpr);
  birdsCanvas.height = Math.round(rect.height * dpr);
  birdsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  birdsAnchor.y = rect.height * 0.62;
  if (bird && bird.state === "ready") {
    bird.x = birdsAnchor.x;
    bird.y = birdsAnchor.y;
  }
  drawBirds();
}

function makeBird() {
  return {
    x: birdsAnchor.x,
    y: birdsAnchor.y,
    vx: 0,
    vy: 0,
    radius: 17,
    state: "ready",
    lastHitBlock: null,
  };
}

function startBirds(levelIndex = 0) {
  cancelAnimationFrame(birdsAnimationId);
  playSound("start");
  birdsLevelIndex = Math.max(0, Math.min(levelIndex, birdsLevels.length - 1));
  birdsRunning = true;
  birdsScore = 0;
  birdsLeft = 3;
  birdsWaiting = 0;
  birdsDragging = false;
  birdsWon = false;
  birdsScoreEl.textContent = "0";
  birdsLevelEl.textContent = `${birdsLevelIndex + 1} / ${birdsLevels.length}`;
  birdsLevelSelect.value = String(birdsLevelIndex);
  birdsLeftEl.textContent = "3";
  birdsGameOver.classList.add("hidden");
  birdsScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");

  // Read layout once after the screen becomes visible. This prevents a
  // blank canvas when opening the game from an immediately hidden overlay.
  void birdsCanvas.offsetHeight;
  const height = birdsCanvas.clientHeight || 520;
  const width = birdsCanvas.clientWidth || 360;
  birdsAnchor = { x: width * 0.34, y: height * 0.62 };
  birdsMaxPull = Math.min(125, Math.max(42, birdsAnchor.x - 22));
  bird = makeBird();
  const ground = height * 0.82;
  const scale = Math.min(width / 360, height / 520);
  const level = birdsLevels[birdsLevelIndex];
  birdsBlocks = level.blocks.map(([x, aboveGround, w, h], index) => ({
    x: width * x,
    y: ground - aboveGround * scale,
    w: w * scale,
    h: h * scale,
    angle: 0,
    vx: 0,
    vy: 0,
    angularVelocity: 0,
    color: index % 2 === 0 ? "#b98a55" : "#c79a61",
  }));
  birdsPigs = level.pigs.map(([x, aboveGround, radius]) => ({
    x: width * x,
    y: ground - aboveGround * scale,
    radius: radius * scale,
    vx: 0,
    vy: 0,
    alive: true,
  }));
  birdsLastTime = performance.now();
  resizeBirds();
  requestAnimationFrame(() => {
    if (birdsRunning) {
      resizeBirds();
      birdsLastTime = performance.now();
    }
  });
  birdsAnimationId = requestAnimationFrame(birdsLoop);
}

function launchNextBird() {
  if (birdsPigs.every((pig) => !pig.alive)) return;
  if (birdsLeft <= 0) {
    endBirds(false);
    return;
  }
  bird = makeBird();
  birdsWaiting = 0;
  birdsLeft -= 1;
  birdsLeftEl.textContent = birdsLeft;
}

function endBirds(won) {
  birdsRunning = false;
  playSound(won ? "win" : "lose");
  birdsWon = won;
  cancelAnimationFrame(birdsAnimationId);
  const allLevelsComplete = won && birdsLevelIndex === birdsLevels.length - 1;
  birdsResultLabel.textContent = allLevelsComplete
    ? "All levels complete"
    : won ? "Level complete" : "The pigs escaped";
  birdsFinalScore.textContent = birdsScore;
  birdsReplayButton.querySelector("span").textContent = won
    ? allLevelsComplete ? "Play again" : "Next level"
    : "Replay level";
  birdsGameOver.classList.remove("hidden");
  drawBirds();
}

function birdsPointerPosition(event) {
  const rect = birdsCanvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function birdsGroundY() {
  return birdsCanvas.clientHeight * 0.82;
}

birdsCanvas.addEventListener("pointerdown", (event) => {
  if (!birdsRunning || !bird || bird.state !== "ready") return;
  const point = birdsPointerPosition(event);
  if (Math.hypot(point.x - bird.x, point.y - bird.y) <= 58) {
    birdsDragging = true;
    birdsCanvas.setPointerCapture(event.pointerId);
  }
});

birdsCanvas.addEventListener("pointermove", (event) => {
  if (!birdsDragging || !bird) return;
  const point = birdsPointerPosition(event);
  const dx = Math.min(0, point.x - birdsAnchor.x);
  const dy = point.y - birdsAnchor.y;
  const distance = Math.hypot(dx, dy);
  const scale = distance > birdsMaxPull ? birdsMaxPull / distance : 1;
  bird.x = birdsAnchor.x + dx * scale;
  bird.y = birdsAnchor.y + dy * scale;
});

birdsCanvas.addEventListener("pointerup", (event) => {
  if (!birdsDragging || !bird) return;
  birdsDragging = false;
  const dx = birdsAnchor.x - bird.x;
  const dy = birdsAnchor.y - bird.y;
  if (Math.hypot(dx, dy) > 12) {
    bird.vx = dx * 22;
    bird.vy = dy * 22;
    bird.state = "flying";
    playSound("launch");
  } else {
    bird.x = birdsAnchor.x;
    bird.y = birdsAnchor.y;
  }
});

function circleHitsBlock(circle, block) {
  const dx = circle.x - block.x;
  const dy = circle.y - block.y;
  const cos = Math.cos(block.angle);
  const sin = Math.sin(block.angle);
  const localX = dx * cos + dy * sin;
  const localY = -dx * sin + dy * cos;
  const closestX = Math.max(-block.w / 2, Math.min(localX, block.w / 2));
  const closestY = Math.max(-block.h / 2, Math.min(localY, block.h / 2));
  return Math.hypot(localX - closestX, localY - closestY) < circle.radius;
}

function blockBounds(block) {
  const cos = Math.abs(Math.cos(block.angle));
  const sin = Math.abs(Math.sin(block.angle));
  return {
    halfWidth: (block.w * cos + block.h * sin) / 2,
    halfHeight: (block.w * sin + block.h * cos) / 2,
  };
}

function defeatBirdPig(pig) {
  if (!pig.alive) return;
  pig.alive = false;
  playSound("coin");
  birdsScore += 500;
  birdsScoreEl.textContent = birdsScore;
}

function updateBirdBlocks(dt, ground, width) {
  for (const block of birdsBlocks) {
    block.vy += 900 * dt;
    block.x += block.vx * dt;
    block.y += block.vy * dt;
    block.angle += block.angularVelocity * dt;
    block.vx *= Math.exp(-1.4 * dt);
    block.angularVelocity *= Math.exp(-1.15 * dt);
  }

  for (let i = 0; i < birdsBlocks.length; i++) {
    const a = birdsBlocks[i];
    for (let j = i + 1; j < birdsBlocks.length; j++) {
      const b = birdsBlocks[j];
      const aBounds = blockBounds(a);
      const bBounds = blockBounds(b);
      const overlapX = aBounds.halfWidth + bBounds.halfWidth - Math.abs(a.x - b.x);
      const overlapY = aBounds.halfHeight + bBounds.halfHeight - Math.abs(a.y - b.y);
      if (overlapX <= 0 || overlapY <= 0) continue;

      if (overlapY < overlapX) {
        const upper = a.y < b.y ? a : b;
        const lower = upper === a ? b : a;
        upper.y -= overlapY;
        upper.vy = Math.min(upper.vy, lower.vy);
      } else {
        const direction = a.x < b.x ? -1 : 1;
        const separation = overlapX / 2;
        a.x += direction * separation;
        b.x -= direction * separation;
        const sharedVelocity = (a.vx + b.vx) * 0.35;
        a.vx = Math.min(a.vx, sharedVelocity);
        b.vx = Math.max(b.vx, sharedVelocity);
        a.angularVelocity += direction * 0.8;
        b.angularVelocity -= direction * 0.8;
      }
    }
  }

  for (const block of birdsBlocks) {
    const bounds = blockBounds(block);
    if (block.y + bounds.halfHeight >= ground) {
      block.y = ground - bounds.halfHeight;
      if (block.vy > 80) block.vy *= -0.12;
      else block.vy = 0;
      block.vx *= 0.86;
      block.angularVelocity *= 0.88;
    }
    if (block.x - bounds.halfWidth < 0) {
      block.x = bounds.halfWidth;
      block.vx = Math.max(0, block.vx) * 0.35;
    } else if (block.x + bounds.halfWidth > width) {
      block.x = width - bounds.halfWidth;
      block.vx = Math.min(0, block.vx) * 0.35;
    }
  }
}

function updateBirdPigs(dt, ground, width) {
  const fatalImpactSpeed = 420;

  for (const pig of birdsPigs) {
    if (!pig.alive) continue;

    const previousX = pig.x;
    const previousY = pig.y;
    pig.vy += 900 * dt;
    pig.x += pig.vx * dt;
    pig.y += pig.vy * dt;

    for (const block of birdsBlocks) {
      const bounds = blockBounds(block);
      const offsetX = pig.x - block.x;
      const offsetY = pig.y - block.y;
      const overlapX = bounds.halfWidth + pig.radius - Math.abs(offsetX);
      const overlapY = bounds.halfHeight + pig.radius - Math.abs(offsetY);
      if (overlapX <= 0 || overlapY <= 0) continue;

      const impactSpeed = Math.hypot(pig.vx - block.vx, pig.vy - block.vy);
      if (impactSpeed > fatalImpactSpeed) {
        defeatBirdPig(pig);
        break;
      }

      const blockTop = block.y - bounds.halfHeight;
      const wasAbove = previousY + pig.radius <= blockTop + Math.max(4, Math.abs(block.vy) * dt);
      if (wasAbove && pig.vy >= block.vy) {
        pig.y = blockTop - pig.radius;
        pig.vx = block.vx;
        pig.vy = block.vy;
      } else if (overlapX < overlapY) {
        pig.x += Math.sign(offsetX || previousX - block.x) * overlapX;
        pig.vx = block.vx;
      } else {
        pig.y += Math.sign(offsetY || 1) * overlapY;
        pig.vy = block.vy;
      }
    }

    if (!pig.alive) continue;
    if (pig.x - pig.radius < 0 || pig.x + pig.radius > width) {
      if (Math.abs(pig.vx) > fatalImpactSpeed) {
        defeatBirdPig(pig);
        continue;
      }
      pig.x = Math.max(pig.radius, Math.min(width - pig.radius, pig.x));
      pig.vx = 0;
    }
    if (pig.y + pig.radius >= ground) {
      if (Math.abs(pig.vy) > fatalImpactSpeed) {
        defeatBirdPig(pig);
        continue;
      }
      pig.y = ground - pig.radius;
      pig.vy = 0;
    }

    pig.vx *= Math.exp(-1.8 * dt);
  }
}

function updateBirds(dt) {
  if (!bird) return;
  const width = birdsCanvas.clientWidth;
  const ground = birdsGroundY();

  if (bird.state === "flying") {
    bird.vy += 620 * dt;
    bird.x += bird.vx * dt;
    bird.y += bird.vy * dt;

    for (const pig of birdsPigs) {
      if (!pig.alive) continue;
      if (Math.hypot(bird.x - pig.x, bird.y - pig.y) < bird.radius + pig.radius) {
        defeatBirdPig(pig);
        bird.vx *= 0.72;
        bird.vy *= -0.35;
      }
    }

    for (const block of birdsBlocks) {
      if (circleHitsBlock(bird, block)) {
        const impact = Math.hypot(bird.vx, bird.vy);
        if (impact > 100 && bird.lastHitBlock !== block) {
          bird.lastHitBlock = block;
          playSound("impact");
          block.vx += bird.vx * 0.2;
          block.vy += bird.vy * 0.12;
          block.angularVelocity += ((bird.x - block.x) / block.w) * (bird.vx >= 0 ? 5 : -5);
          if (!block.scored) {
            birdsScore += 50;
            birdsScoreEl.textContent = birdsScore;
            block.scored = true;
          }
          bird.vx *= 0.55;
          bird.vy *= -0.35;
        } else if (impact <= 100 && bird.lastHitBlock !== block) {
          bird.lastHitBlock = block;
          playSound("impact");
          bird.vx *= -0.38;
        }
      }
    }
    if (!birdsBlocks.some((block) => circleHitsBlock(bird, block))) {
      bird.lastHitBlock = null;
    }

    if (bird.y + bird.radius >= ground) {
      bird.y = ground - bird.radius;
      bird.vy *= -0.38;
      bird.vx *= 0.78;
      if (Math.abs(bird.vx) < 12 && Math.abs(bird.vy) < 18) {
        bird.state = "spent";
        birdsWaiting = 0.85;
      }
    }
    if (bird.x > width + 80 || bird.x < -80 || bird.y > ground + 100) {
      bird.state = "spent";
      birdsWaiting = 0.85;
    }

  } else if (bird.state === "spent") {
    birdsWaiting -= dt;
    if (birdsWaiting <= 0) launchNextBird();
  }
  updateBirdBlocks(dt, ground, width);
  updateBirdPigs(dt, ground, width);

  if (birdsPigs.every((pig) => !pig.alive)) {
    birdsScore += birdsLeft * 150;
    birdsScoreEl.textContent = birdsScore;
    endBirds(true);
  }
}

function drawBirds() {
  const width = birdsCanvas.clientWidth;
  const height = birdsCanvas.clientHeight;
  if (!width || !height) return;
  const ground = birdsGroundY();

  const sky = birdsCtx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#74bdd8");
  sky.addColorStop(1, "#d8edf0");
  birdsCtx.fillStyle = sky;
  birdsCtx.fillRect(0, 0, width, height);

  birdsCtx.fillStyle = "rgba(255,255,255,0.72)";
  for (const cloud of [[width * 0.18, 90, 28], [width * 0.72, 62, 38], [width * 0.52, 135, 22]]) {
    birdsCtx.beginPath();
    birdsCtx.arc(cloud[0], cloud[1], cloud[2], 0, Math.PI * 2);
    birdsCtx.arc(cloud[0] + cloud[2] * 0.9, cloud[1] + 8, cloud[2] * 0.65, 0, Math.PI * 2);
    birdsCtx.fill();
  }

  birdsCtx.fillStyle = "#65a641";
  birdsCtx.fillRect(0, ground, width, height - ground);
  birdsCtx.fillStyle = "#4d862f";
  for (let x = -20; x < width; x += 28) {
    birdsCtx.beginPath();
    birdsCtx.moveTo(x, ground);
    birdsCtx.lineTo(x + 12, ground - 16);
    birdsCtx.lineTo(x + 24, ground);
    birdsCtx.fill();
  }

  birdsCtx.strokeStyle = "#6f4426";
  birdsCtx.lineWidth = 10;
  birdsCtx.lineCap = "round";
  birdsCtx.beginPath();
  birdsCtx.moveTo(birdsAnchor.x - 18, birdsAnchor.y + 18);
  birdsCtx.lineTo(birdsAnchor.x - 5, birdsAnchor.y - 30);
  birdsCtx.moveTo(birdsAnchor.x + 18, birdsAnchor.y + 18);
  birdsCtx.lineTo(birdsAnchor.x + 5, birdsAnchor.y - 30);
  birdsCtx.stroke();

  if (bird && bird.state === "ready") {
    birdsCtx.strokeStyle = "#3a2620";
    birdsCtx.lineWidth = 5;
    birdsCtx.beginPath();
    birdsCtx.moveTo(birdsAnchor.x - 8, birdsAnchor.y - 18);
    birdsCtx.lineTo(bird.x, bird.y);
    birdsCtx.moveTo(birdsAnchor.x + 8, birdsAnchor.y - 18);
    birdsCtx.lineTo(bird.x, bird.y);
    birdsCtx.stroke();
  }

  for (const block of birdsBlocks) {
    birdsCtx.save();
    birdsCtx.translate(block.x, block.y);
    birdsCtx.rotate(block.angle);
    birdsCtx.fillStyle = block.color;
    birdsCtx.fillRect(-block.w / 2, -block.h / 2, block.w, block.h);
    birdsCtx.strokeStyle = "#7d5a3a";
    birdsCtx.lineWidth = 2;
    birdsCtx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
    birdsCtx.restore();
  }

  for (const pig of birdsPigs) {
    if (!pig.alive) continue;
    birdsCtx.fillStyle = "#9bd46a";
    birdsCtx.beginPath();
    birdsCtx.arc(pig.x, pig.y, pig.radius, 0, Math.PI * 2);
    birdsCtx.fill();
    birdsCtx.strokeStyle = "#74a94d";
    birdsCtx.lineWidth = 3;
    birdsCtx.stroke();
    birdsCtx.fillStyle = "#27451f";
    birdsCtx.beginPath();
    birdsCtx.arc(pig.x - 7, pig.y - 5, 3, 0, Math.PI * 2);
    birdsCtx.arc(pig.x + 7, pig.y - 5, 3, 0, Math.PI * 2);
    birdsCtx.fill();
    birdsCtx.fillStyle = "#78a951";
    birdsCtx.fillRect(pig.x - 7, pig.y + 5, 14, 7);
  }

  if (bird) {
    birdsCtx.save();
    birdsCtx.translate(bird.x, bird.y);
    birdsCtx.fillStyle = "#e84b35";
    birdsCtx.beginPath();
    birdsCtx.arc(0, 0, bird.radius, 0, Math.PI * 2);
    birdsCtx.fill();
    birdsCtx.fillStyle = "#b9362a";
    birdsCtx.beginPath();
    birdsCtx.moveTo(-11, -10);
    birdsCtx.quadraticCurveTo(-20, -18, -24, -5);
    birdsCtx.quadraticCurveTo(-14, -4, -11, -10);
    birdsCtx.fill();
    birdsCtx.fillStyle = "#ffc84a";
    birdsCtx.beginPath();
    birdsCtx.moveTo(13, -2);
    birdsCtx.lineTo(31, 4);
    birdsCtx.lineTo(12, 9);
    birdsCtx.closePath();
    birdsCtx.fill();
    birdsCtx.fillStyle = "#26323a";
    birdsCtx.beginPath();
    birdsCtx.arc(7, -6, 3, 0, Math.PI * 2);
    birdsCtx.fill();
    birdsCtx.restore();
  }
}

function birdsLoop(time) {
  if (!birdsRunning) return;
  const dt = Math.min(0.032, (time - birdsLastTime) / 1000);
  birdsLastTime = time;
  const steps = Math.ceil(dt / 0.008);
  for (let step = 0; step < steps && birdsRunning; step++) {
    updateBirds(dt / steps);
  }
  drawBirds();
  if (birdsRunning) birdsAnimationId = requestAnimationFrame(birdsLoop);
}

document.getElementById("angryBirdsCard").addEventListener("click", () => startBirds());
birdsLevelSelect.addEventListener("change", () => {
  if (devModeEnabled) startBirds(Number(birdsLevelSelect.value));
});
document.getElementById("birdsReplay").addEventListener("click", () => {
  if (!birdsWon) {
    startBirds(birdsLevelIndex);
  } else {
    startBirds(birdsLevelIndex + 1 < birdsLevels.length ? birdsLevelIndex + 1 : 0);
  }
});
document.getElementById("birdsHomeButton").addEventListener("click", () => {
  birdsRunning = false;
  cancelAnimationFrame(birdsAnimationId);
  birdsScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});

window.addEventListener("resize", () => {
  if (!birdsScreen.classList.contains("hidden")) resizeBirds();
});

const jumperScreen = document.getElementById("jumperScreen");
const jumperCanvas = document.getElementById("jumperCanvas");
const jumperCtx = jumperCanvas.getContext("2d");
const jumperLevelEl = document.getElementById("jumperLevel");
const jumperLevelSelect = document.getElementById("jumperLevelSelect");
const jumperComplete = document.getElementById("jumperComplete");
const jumperCompleteTitle = document.getElementById("jumperCompleteTitle");
const jumperCompleteMessage = document.getElementById("jumperCompleteMessage");
const jumperNextButton = document.getElementById("jumperNextButton");
const jumperShop = document.getElementById("jumperShop");
const jumperCharacterList = document.getElementById("jumperCharacterList");

function renderJumperShop() {
  jumperCharacterList.replaceChildren();
  for (const character of jumperCharacters) {
    const unlocked = unlockedJumperCharacters.has(character.id);
    const selected = character.id === selectedJumperCharacterId;
    const card = document.createElement("article");
    card.className = "jumper-character-card";

    const swatch = document.createElement("span");
    swatch.className = "jumper-character-swatch";
    swatch.style.backgroundColor = character.color;
    swatch.style.color = character.color;
    swatch.setAttribute("aria-hidden", "true");

    const copy = document.createElement("span");
    copy.className = "jumper-character-copy";
    const name = document.createElement("strong");
    name.textContent = character.name;
    const benefit = document.createElement("span");
    benefit.textContent = character.benefit;
    copy.append(name, benefit);

    const action = document.createElement("button");
    action.type = "button";
    action.dataset.characterId = character.id;
    action.disabled = selected || (!unlocked && state.coins < character.price);
    action.textContent = selected
      ? "Selected"
      : unlocked ? "Choose" : `Unlock · ${character.price}`;
    card.append(swatch, copy, action);
    jumperCharacterList.append(card);
  }
}

function createJumperLevel(levelNumber) {
  const layouts = [
    [[0, 0.84, 0.2], [0.21, 0.71, 0.15], [0.41, 0.62, 0.14], [0.62, 0.71, 0.14], [0.82, 0.58, 0.17]],
    [[0, 0.84, 0.17], [0.17, 0.75, 0.14], [0.34, 0.63, 0.13], [0.52, 0.54, 0.13], [0.69, 0.65, 0.12], [0.84, 0.49, 0.15]],
    [[0, 0.85, 0.18], [0.23, 0.72, 0.14], [0.45, 0.58, 0.14], [0.65, 0.69, 0.13], [0.84, 0.59, 0.16]],
    [[0, 0.84, 0.17], [0.18, 0.73, 0.13], [0.37, 0.62, 0.13], [0.56, 0.52, 0.13], [0.73, 0.64, 0.12], [0.86, 0.48, 0.14]],
    [[0, 0.84, 0.2], [0.15, 0.7, 0.14], [0.32, 0.76, 0.13], [0.5, 0.62, 0.12], [0.68, 0.53, 0.13], [0.84, 0.64, 0.16]],
    [[0, 0.84, 0.18], [0.19, 0.75, 0.13], [0.39, 0.63, 0.13], [0.58, 0.55, 0.12], [0.74, 0.66, 0.12], [0.86, 0.54, 0.14]],
    [[0, 0.85, 0.19], [0.23, 0.72, 0.14], [0.43, 0.6, 0.13], [0.64, 0.71, 0.13], [0.84, 0.58, 0.16]],
    [[0, 0.84, 0.17], [0.16, 0.73, 0.13], [0.34, 0.61, 0.13], [0.53, 0.5, 0.12], [0.71, 0.62, 0.12], [0.86, 0.53, 0.14]],
  ];
  const variation = levelNumber - 17;
  const platforms = layouts[variation % layouts.length].map(([x, y, width], index, layout) => {
    const platformX = index === 0 || index === layout.length - 1
      ? x
      : x + Math.sin(variation * 0.73 + index * 1.9) * 0.015;
    return [
      platformX,
      y + Math.sin(variation * 0.61 + index * 2.4) * 0.018,
      Math.min(1 - platformX, width + Math.sin(variation * 0.47 + index * 1.6) * 0.01),
    ];
  });
  const spikeIndices = levelNumber % 12 === 0
    ? [1, platforms.length - 2]
    : levelNumber % 3 === 0
      ? [Math.floor(platforms.length / 2)]
      : [];

  return {
    platforms,
    spikes: spikeIndices.map((index) => [
      platforms[index][0] + platforms[index][2] * 0.54,
      platforms[index][1],
      0.045,
    ]),
  };
}
const JUMPER_LEVELS = [
  { platforms: [[0, 0.83, 0.22], [0.28, 0.71, 0.19], [0.55, 0.59, 0.18], [0.82, 0.75, 0.18]] },
  { platforms: [[0, 0.84, 0.19], [0.23, 0.72, 0.15], [0.44, 0.62, 0.17], [0.67, 0.72, 0.14], [0.85, 0.55, 0.15]] },
  { platforms: [[0, 0.84, 0.18], [0.21, 0.70, 0.14], [0.41, 0.55, 0.17], [0.64, 0.65, 0.14], [0.83, 0.49, 0.17]] },
  { platforms: [[0, 0.84, 0.2], [0.23, 0.76, 0.13], [0.42, 0.63, 0.16], [0.64, 0.52, 0.13], [0.83, 0.72, 0.17]] },
  { platforms: [[0, 0.85, 0.19], [0.22, 0.71, 0.14], [0.42, 0.58, 0.13], [0.61, 0.67, 0.13], [0.79, 0.52, 0.2]] },
  { platforms: [[0, 0.85, 0.16], [0.19, 0.73, 0.13], [0.38, 0.6, 0.13], [0.57, 0.48, 0.13], [0.74, 0.63, 0.11], [0.87, 0.43, 0.13]] },
  { platforms: [[0, 0.85, 0.17], [0.2, 0.74, 0.11], [0.37, 0.62, 0.12], [0.54, 0.5, 0.11], [0.7, 0.62, 0.11], [0.85, 0.48, 0.15]] },
  { platforms: [[0, 0.85, 0.15], [0.18, 0.73, 0.11], [0.34, 0.61, 0.11], [0.5, 0.49, 0.11], [0.66, 0.61, 0.11], [0.81, 0.46, 0.19]] },
  {
    platforms: [[0, 0.84, 0.2], [0.23, 0.72, 0.15], [0.45, 0.62, 0.15], [0.67, 0.7, 0.14], [0.85, 0.53, 0.15]],
    spikes: [[0.3, 0.72, 0.075], [0.7, 0.7, 0.065]],
  },
  {
    platforms: [[0, 0.84, 0.19], [0.23, 0.72, 0.15], [0.69, 0.56, 0.16], [0.85, 0.7, 0.15]],
    movingPlatforms: [[0.42, 0.64, 0.13, 0.14, 1.5, 0]],
  },
  {
    platforms: [[0, 0.85, 0.17], [0.2, 0.73, 0.14], [0.42, 0.63, 0.13], [0.7, 0.68, 0.13], [0.86, 0.5, 0.14]],
    movingPlatforms: [[0.54, 0.54, 0.11, 0.08, 1.3, 1]],
    spikes: [[0.24, 0.73, 0.06], [0.73, 0.68, 0.055]],
  },
  {
    platforms: [[0, 0.84, 0.18], [0.23, 0.73, 0.14], [0.48, 0.61, 0.14], [0.82, 0.54, 0.17]],
    portals: [[0.52, 0.56], [0.76, 0.47]],
  },
  {
    platforms: [[0, 0.85, 0.17], [0.2, 0.73, 0.13], [0.64, 0.61, 0.14], [0.84, 0.5, 0.15]],
    movingPlatforms: [[0.37, 0.66, 0.12, 0.15, 1.7, 0.7]],
    spikes: [[0.22, 0.73, 0.055], [0.67, 0.61, 0.06]],
  },
  {
    platforms: [[0, 0.85, 0.17], [0.2, 0.73, 0.13], [0.42, 0.63, 0.13], [0.7, 0.62, 0.13], [0.85, 0.48, 0.14]],
    portals: [[0.48, 0.57], [0.68, 0.54]],
    spikes: [[0.22, 0.73, 0.06], [0.73, 0.62, 0.055]],
  },
  {
    platforms: [[0, 0.85, 0.17], [0.2, 0.74, 0.12], [0.63, 0.62, 0.13], [0.84, 0.49, 0.15]],
    movingPlatforms: [[0.37, 0.67, 0.12, 0.15, 1.8, 1.2]],
    portals: [[0.47, 0.6], [0.68, 0.55]],
    spikes: [[0.22, 0.74, 0.05], [0.65, 0.62, 0.055]],
  },
  {
    platforms: [[0, 0.85, 0.16], [0.19, 0.74, 0.12], [0.65, 0.64, 0.13], [0.85, 0.48, 0.15]],
    movingPlatforms: [[0.37, 0.67, 0.11, 0.11, 1.7, 0.2], [0.5, 0.56, 0.11, 0.1, 1.5, 2]],
    portals: [[0.43, 0.6], [0.7, 0.55]],
    spikes: [[0.21, 0.74, 0.05], [0.68, 0.64, 0.055]],
  },
  ...Array.from({ length: 84 }, (_, index) => createJumperLevel(index + 17)),
];

for (const [levelIndex, level] of JUMPER_LEVELS.entries()) {
  const platforms = level.platforms;
  if (!level.movingPlatforms?.length) {
    const gaps = platforms.slice(0, -1).map((platform, index) => ({
      left: platform[0] + platform[2],
      right: platforms[index + 1][0],
      y: (platform[1] + platforms[index + 1][1]) / 2 - 0.025,
    })).filter((gap) => gap.right - gap.left > 0.06);
    const gap = gaps.reduce((widest, current) =>
      current.right - current.left > widest.right - widest.left ? current : widest,
    gaps[0] || { left: 0.42, right: 0.58, y: 0.68 });
    const gapWidth = gap.right - gap.left;
    const platformWidth = Math.min(0.12, gapWidth * 0.72);
    level.movingPlatforms = [[
      (gap.left + gap.right - platformWidth) / 2,
      gap.y,
      platformWidth,
      Math.max(0.012, Math.min(0.04, (gapWidth - platformWidth) / 2)),
      1.25 + (levelIndex % 4) * 0.16,
      levelIndex * 0.73,
    ]];
  }
  if (!level.portals || level.portals.length < 2) {
    const firstPortalPlatform = platforms[1];
    const secondPortalPlatform = platforms[Math.max(1, platforms.length - 2)];
    level.portals = [firstPortalPlatform, secondPortalPlatform].map(([x, y, width]) => [
      x + width / 2,
      y - 0.035,
    ]);
  }
  level.coins = [...new Set([
    1,
    Math.floor((platforms.length - 1) / 2),
    Math.max(1, platforms.length - 2),
  ])].map((platformIndex) => {
    const [x, y, width] = platforms[platformIndex];
    return [x + width / 2, y - 0.04];
  });
}

const jumperCharacters = [
  { id: "starter", name: "Rookie", price: 0, benefit: "Balanced movement", color: "#ff785f", speed: 1, jump: 1 },
  { id: "sprinter", name: "Dash", price: 18, benefit: "15% faster movement", color: "#56d9c2", speed: 1.15, jump: 1 },
  { id: "hopper", name: "Hopper", price: 30, benefit: "20% higher jumps", color: "#ffd166", speed: 1, jump: 1.2 },
  { id: "comet", name: "Comet", price: 50, benefit: "10% faster and higher", color: "#b69cff", speed: 1.1, jump: 1.1 },
];
const jumperCharactersById = new Map(jumperCharacters.map((character) => [character.id, character]));
const unlockedJumperCharacters = new Set(
  (localStorage.getItem("nightDriverUnlockedJumperCharacters") || "starter")
    .split(",")
    .filter((id) => jumperCharactersById.has(id)),
);
unlockedJumperCharacters.add("starter");
let selectedJumperCharacterId = localStorage.getItem("nightDriverSelectedJumperCharacter") || "starter";
if (!unlockedJumperCharacters.has(selectedJumperCharacterId)) selectedJumperCharacterId = "starter";
const claimedJumperCoins = new Set(
  (localStorage.getItem("nightDriverJumperCollectedCoins") || "").split(",").filter(Boolean),
);
const jumperControls = { left: false, right: false };
let jumperLevelIndex = 0;
let jumperRunning = false;
let jumperShopShouldResume = false;
let jumperAnimationId = 0;
let jumperLastTime = 0;
let jumperTime = 0;
let jumperPortalCooldown = 0;
let jumperPortalLock = -1;
let jumperPlatforms = [];
let jumperSpikes = [];
let jumperPortals = [];
let jumperCoins = [];
let jumperPlayer = { x: 0, y: 0, vx: 0, vy: 0, width: 28, height: 38, grounded: false };

function resizeJumper() {
  const rect = jumperCanvas.getBoundingClientRect();
  const oldWidth = jumperCanvas.clientWidth;
  const oldHeight = jumperCanvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  jumperCanvas.width = Math.round(rect.width * dpr);
  jumperCanvas.height = Math.round(rect.height * dpr);
  jumperCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (oldWidth && oldHeight && jumperPlayer.y) {
    jumperPlayer.x *= rect.width / oldWidth;
    jumperPlayer.y *= rect.height / oldHeight;
    jumperPlayer.vx *= rect.width / oldWidth;
    jumperPlayer.vy *= rect.height / oldHeight;
    jumperPlayer.grounded = false;
    jumperPlayer.platform = null;
  }
  jumperPlayer.width = Math.max(22, Math.min(32, rect.width * 0.075));
  jumperPlayer.height = jumperPlayer.width * 1.35;
  const level = JUMPER_LEVELS[jumperLevelIndex];
  jumperPlatforms = [
    ...level.platforms.map(([x, y, width]) => ({
      x: rect.width * x,
      y: rect.height * y,
      width: rect.width * width,
      moving: false,
      dx: 0,
    })),
    ...(level.movingPlatforms || []).map(([x, y, width, travel, speed, phase]) => ({
      x: rect.width * x,
      y: rect.height * y,
      width: rect.width * width,
      moving: true,
      baseX: rect.width * x,
      travel: rect.width * travel,
      speed,
      phase,
      dx: 0,
    })),
  ];
  jumperSpikes = (level.spikes || []).map(([x, y, width]) => ({
    x: rect.width * x,
    y: rect.height * y,
    width: rect.width * width,
  }));
  jumperPortals = (level.portals || []).map(([x, y]) => ({
    x: rect.width * x,
    y: rect.height * y,
    radius: Math.max(15, Math.min(22, rect.width * 0.05)),
  }));
  jumperCoins = (level.coins || []).map(([x, y], coinIndex) => ({
    id: `${jumperLevelIndex}:${coinIndex}`,
    x: rect.width * x,
    y: rect.height * y,
    radius: Math.max(7, Math.min(10, rect.width * 0.025)),
  })).filter((coin) => !claimedJumperCoins.has(coin.id));
  if (!jumperPlayer.y) resetJumperPlayer();
  drawJumper();
}

function resetJumperPlayer() {
  const start = jumperPlatforms[0];
  if (!start) return;
  jumperPlayer.x = start.x + Math.min(start.width * 0.42, 34);
  jumperPlayer.y = start.y - jumperPlayer.height;
  jumperPlayer.vx = 0;
  jumperPlayer.vy = 0;
  jumperPlayer.grounded = true;
  jumperPlayer.platform = start;
  jumperPortalCooldown = 0;
  jumperPortalLock = -1;
}

function startJumper(levelIndex = jumperLevelIndex) {
  cancelAnimationFrame(jumperAnimationId);
  playSound("start");
  jumperLevelIndex = Math.max(0, Math.min(levelIndex, JUMPER_LEVELS.length - 1));
  jumperRunning = true;
  jumperTime = 0;
  jumperControls.left = false;
  jumperControls.right = false;
  jumperShop.classList.add("hidden");
  jumperLevelEl.textContent = `${jumperLevelIndex + 1} / ${JUMPER_LEVELS.length}`;
  jumperLevelSelect.value = String(jumperLevelIndex);
  jumperComplete.classList.add("hidden");
  jumperScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  void jumperCanvas.offsetHeight;
  resizeJumper();
  resetJumperPlayer();
  jumperLastTime = performance.now();
  jumperAnimationId = requestAnimationFrame(jumperLoop);
}

function jumperJump() {
  if (jumperRunning && jumperPlayer.grounded) {
    playSound("jump");
    const character = jumperCharactersById.get(selectedJumperCharacterId);
    jumperPlayer.vy = -Math.max(500, jumperCanvas.clientHeight * 1.05) * character.jump;
    jumperPlayer.grounded = false;
    jumperPlayer.platform = null;
  }
}

function finishJumperLevel() {
  jumperRunning = false;
  playSound("win");
  cancelAnimationFrame(jumperAnimationId);
  jumperControls.left = false;
  jumperControls.right = false;
  const unlocked = Math.max(
    Number(localStorage.getItem("nightDriverJumperUnlocked") || 1),
    jumperLevelIndex + 2,
  );
  localStorage.setItem("nightDriverJumperUnlocked", String(Math.min(unlocked, JUMPER_LEVELS.length)));
  const isFinalLevel = jumperLevelIndex === JUMPER_LEVELS.length - 1;
  jumperCompleteTitle.textContent = isFinalLevel
    ? `All ${JUMPER_LEVELS.length} levels complete!`
    : "Level complete!";
  jumperCompleteMessage.textContent = isFinalLevel
    ? "You made it through every platform."
    : "The door to the next level is open.";
  jumperNextButton.querySelector("span").textContent = isFinalLevel ? "Play again" : "Next level";
  jumperComplete.classList.remove("hidden");
  drawJumper();
}

function updateJumper(dt) {
  const width = jumperCanvas.clientWidth;
  const height = jumperCanvas.clientHeight;
  const previousBottom = jumperPlayer.y + jumperPlayer.height;
  const standingPlatform = jumperPlayer.platform;
  jumperTime += dt;
  for (const platform of jumperPlatforms) {
    if (!platform.moving) continue;
    const previousX = platform.x;
    platform.x = platform.baseX +
      platform.travel * (0.5 + 0.5 * Math.sin(jumperTime * platform.speed + platform.phase));
    platform.dx = platform.x - previousX;
  }
  if (jumperPlayer.grounded && standingPlatform?.moving) {
    jumperPlayer.x += standingPlatform.dx;
  }

  const direction = Number(jumperControls.right) - Number(jumperControls.left);
  const character = jumperCharactersById.get(selectedJumperCharacterId);
  jumperPlayer.vx = direction * Math.max(170, width * 0.56) * character.speed;
  jumperPlayer.x += jumperPlayer.vx * dt;
  jumperPlayer.x = Math.max(0, Math.min(width - jumperPlayer.width, jumperPlayer.x));
  jumperPlayer.vy += Math.max(1200, height * 2.45) * dt;
  jumperPlayer.y += jumperPlayer.vy * dt;
  jumperPlayer.grounded = false;
  jumperPlayer.platform = null;

  if (jumperPlayer.vy >= 0) {
    for (const platform of jumperPlatforms) {
      const bottom = jumperPlayer.y + jumperPlayer.height;
      const overlapsX = jumperPlayer.x + jumperPlayer.width > platform.x &&
        jumperPlayer.x < platform.x + platform.width;
      if (overlapsX && previousBottom <= platform.y + 2 && bottom >= platform.y) {
        jumperPlayer.y = platform.y - jumperPlayer.height;
        jumperPlayer.vy = 0;
        jumperPlayer.grounded = true;
        jumperPlayer.platform = platform;
        break;
      }
    }
  }

  const spikeHeight = Math.max(12, height * 0.026);
  for (const spike of jumperSpikes) {
    const overlapsX = jumperPlayer.x + jumperPlayer.width > spike.x &&
      jumperPlayer.x < spike.x + spike.width;
    const overlapsY = jumperPlayer.y + jumperPlayer.height > spike.y - spikeHeight &&
      jumperPlayer.y < spike.y;
    if (overlapsX && overlapsY) {
      playSound("damage");
      resetJumperPlayer();
      return;
    }
  }

  jumperCoins = jumperCoins.filter((coin) => {
    const closestX = Math.max(jumperPlayer.x, Math.min(coin.x, jumperPlayer.x + jumperPlayer.width));
    const closestY = Math.max(jumperPlayer.y, Math.min(coin.y, jumperPlayer.y + jumperPlayer.height));
    if (Math.hypot(coin.x - closestX, coin.y - closestY) < coin.radius) {
      playSound("coin");
      claimedJumperCoins.add(coin.id);
      localStorage.setItem("nightDriverJumperCollectedCoins", [...claimedJumperCoins].join(","));
      changePitCoins(1);
      return false;
    }
    return true;
  });

  if (jumperPortalLock >= 0) {
    const lockedPortal = jumperPortals[jumperPortalLock];
    if (!lockedPortal || Math.hypot(
      jumperPlayer.x + jumperPlayer.width / 2 - lockedPortal.x,
      jumperPlayer.y + jumperPlayer.height / 2 - lockedPortal.y,
    ) > lockedPortal.radius + Math.max(jumperPlayer.width, jumperPlayer.height) * 0.4) {
      jumperPortalLock = -1;
    }
  }
  jumperPortalCooldown = Math.max(0, jumperPortalCooldown - dt);
  if (jumperPortalCooldown === 0 && jumperPortalLock < 0 && jumperPortals.length === 2) {
    for (let index = 0; index < jumperPortals.length; index++) {
      const portal = jumperPortals[index];
      const closeEnough = Math.hypot(
        jumperPlayer.x + jumperPlayer.width / 2 - portal.x,
        jumperPlayer.y + jumperPlayer.height / 2 - portal.y,
      ) < portal.radius + Math.max(jumperPlayer.width, jumperPlayer.height) * 0.45;
      if (!closeEnough) continue;

      const exitIndex = (index + 1) % jumperPortals.length;
      const exit = jumperPortals[exitIndex];
      jumperPlayer.x = exit.x - jumperPlayer.width / 2;
      jumperPlayer.y = exit.y - jumperPlayer.height / 2;
      jumperPlayer.grounded = false;
      jumperPlayer.platform = null;
      jumperPortalCooldown = 0.55;
      jumperPortalLock = exitIndex;
      playSound("portal");
      break;
    }
  }

  const goalPlatform = jumperPlatforms[jumperPlatforms.length - 1];
  const doorWidth = Math.max(24, width * 0.075);
  const doorHeight = Math.max(42, height * 0.105);
  const doorX = goalPlatform.x + Math.max(0, goalPlatform.width - doorWidth - 6);
  const doorY = goalPlatform.y - doorHeight;
  if (
    jumperPlayer.x + jumperPlayer.width > doorX &&
    jumperPlayer.x < doorX + doorWidth &&
    jumperPlayer.y + jumperPlayer.height > doorY &&
    jumperPlayer.y < goalPlatform.y
  ) {
    finishJumperLevel();
  } else if (jumperPlayer.y > height + jumperPlayer.height) {
    playSound("damage");
    resetJumperPlayer();
  }
}

function drawJumper() {
  const width = jumperCanvas.clientWidth;
  const height = jumperCanvas.clientHeight;
  if (!width || !height) return;

  const sky = jumperCtx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#40466f");
  sky.addColorStop(0.58, "#7d7199");
  sky.addColorStop(1, "#d08b91");
  jumperCtx.fillStyle = sky;
  jumperCtx.fillRect(0, 0, width, height);

  jumperCtx.fillStyle = "rgba(255,244,215,0.8)";
  for (const [x, y, radius] of [
    [0.14, 0.16, 1.5], [0.79, 0.12, 1.3], [0.47, 0.24, 1.1],
    [0.88, 0.34, 1.5], [0.25, 0.39, 1.2], [0.65, 0.2, 1],
  ]) {
    jumperCtx.beginPath();
    jumperCtx.arc(width * x, height * y, radius, 0, Math.PI * 2);
    jumperCtx.fill();
  }

  jumperCtx.fillStyle = "rgba(47,48,76,0.24)";
  jumperCtx.beginPath();
  jumperCtx.moveTo(0, height * 0.76);
  jumperCtx.lineTo(width * 0.25, height * 0.56);
  jumperCtx.lineTo(width * 0.48, height * 0.76);
  jumperCtx.lineTo(width * 0.72, height * 0.58);
  jumperCtx.lineTo(width, height * 0.78);
  jumperCtx.lineTo(width, height);
  jumperCtx.lineTo(0, height);
  jumperCtx.fill();

  for (const platform of jumperPlatforms) {
    if (platform.moving) {
      jumperCtx.fillStyle = "#34445d";
      jumperCtx.fillRect(platform.x, platform.y, platform.width, 14);
      jumperCtx.fillStyle = "#ffc66d";
      jumperCtx.fillRect(platform.x, platform.y, platform.width, 6);
      jumperCtx.fillStyle = "rgba(255,255,255,0.28)";
      jumperCtx.fillRect(platform.x + 5, platform.y + 9, Math.max(0, platform.width - 10), 2);
    } else {
      jumperCtx.fillStyle = "#324353";
      jumperCtx.fillRect(platform.x, platform.y, platform.width, height - platform.y + 2);
      jumperCtx.fillStyle = "#75e0aa";
      jumperCtx.fillRect(platform.x, platform.y, platform.width, 8);
      jumperCtx.fillStyle = "rgba(255,255,255,0.18)";
      jumperCtx.fillRect(platform.x + 5, platform.y + 13, Math.max(0, platform.width - 10), 2);
    }
  }

  const spikeHeight = Math.max(12, height * 0.026);
  for (const spike of jumperSpikes) {
    const spikeCount = Math.max(1, Math.floor(spike.width / 12));
    const spikeWidth = spike.width / spikeCount;
    for (let index = 0; index < spikeCount; index++) {
      const left = spike.x + index * spikeWidth;
      jumperCtx.fillStyle = "#ff665f";
      jumperCtx.beginPath();
      jumperCtx.moveTo(left, spike.y);
      jumperCtx.lineTo(left + spikeWidth * 0.5, spike.y - spikeHeight);
      jumperCtx.lineTo(left + spikeWidth, spike.y);
      jumperCtx.closePath();
      jumperCtx.fill();
      jumperCtx.strokeStyle = "#ffd1b2";
      jumperCtx.lineWidth = 1;
      jumperCtx.beginPath();
      jumperCtx.moveTo(left + spikeWidth * 0.5, spike.y - spikeHeight + 3);
      jumperCtx.lineTo(left + spikeWidth * 0.76, spike.y - spikeHeight * 0.45);
      jumperCtx.stroke();
    }
  }

  for (let index = 0; index < jumperPortals.length; index++) {
    const portal = jumperPortals[index];
    const color = index === 0 ? "#65eaff" : "#d88bff";
    jumperCtx.save();
    jumperCtx.translate(portal.x, portal.y);
    jumperCtx.rotate(Math.sin(jumperTime * 2 + index) * 0.08);
    jumperCtx.shadowColor = color;
    jumperCtx.shadowBlur = 18;
    jumperCtx.strokeStyle = color;
    jumperCtx.lineWidth = 5;
    jumperCtx.beginPath();
    jumperCtx.ellipse(0, 0, portal.radius * 0.68, portal.radius, 0, 0, Math.PI * 2);
    jumperCtx.stroke();
    jumperCtx.shadowBlur = 0;
    jumperCtx.fillStyle = "rgba(30,35,70,0.78)";
    jumperCtx.beginPath();
    jumperCtx.ellipse(0, 0, portal.radius * 0.47, portal.radius * 0.78, 0, 0, Math.PI * 2);
    jumperCtx.fill();
    jumperCtx.strokeStyle = "rgba(255,255,255,0.72)";
    jumperCtx.lineWidth = 1.5;
    jumperCtx.beginPath();
    jumperCtx.ellipse(0, 0, portal.radius * 0.68, portal.radius, 0, 0, Math.PI * 2);
    jumperCtx.stroke();
    jumperCtx.restore();
  }

  for (const coin of jumperCoins) {
    jumperCtx.save();
    jumperCtx.shadowColor = "#ffd36d";
    jumperCtx.shadowBlur = 12;
    jumperCtx.fillStyle = "#ffd36d";
    jumperCtx.beginPath();
    jumperCtx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
    jumperCtx.fill();
    jumperCtx.shadowBlur = 0;
    jumperCtx.strokeStyle = "#fff2bc";
    jumperCtx.lineWidth = 2;
    jumperCtx.beginPath();
    jumperCtx.arc(coin.x, coin.y, coin.radius * 0.58, 0, Math.PI * 2);
    jumperCtx.stroke();
    jumperCtx.restore();
  }

  const goal = jumperPlatforms[jumperPlatforms.length - 1];
  const doorWidth = Math.max(24, width * 0.075);
  const doorHeight = Math.max(42, height * 0.105);
  const doorX = goal.x + Math.max(0, goal.width - doorWidth - 6);
  const doorY = goal.y - doorHeight;
  jumperCtx.save();
  jumperCtx.shadowColor = "#ffe4a3";
  jumperCtx.shadowBlur = 16;
  jumperCtx.fillStyle = "#9262a2";
  jumperCtx.beginPath();
  jumperCtx.roundRect(doorX, doorY, doorWidth, doorHeight, [9, 9, 0, 0]);
  jumperCtx.fill();
  jumperCtx.shadowBlur = 0;
  jumperCtx.strokeStyle = "#ffe4a3";
  jumperCtx.lineWidth = 3;
  jumperCtx.stroke();
  jumperCtx.fillStyle = "#ffe4a3";
  jumperCtx.beginPath();
  jumperCtx.arc(doorX + doorWidth * 0.76, doorY + doorHeight * 0.57, 2, 0, Math.PI * 2);
  jumperCtx.fill();
  jumperCtx.restore();

  jumperCtx.fillStyle = "rgba(0,0,0,0.2)";
  jumperCtx.beginPath();
  jumperCtx.ellipse(
    jumperPlayer.x + jumperPlayer.width / 2,
    jumperPlayer.y + jumperPlayer.height + 3,
    jumperPlayer.width * 0.62,
    4,
    0,
    0,
    Math.PI * 2,
  );
  jumperCtx.fill();
  const selectedCharacter = jumperCharactersById.get(selectedJumperCharacterId);
  jumperCtx.fillStyle = selectedCharacter.color;
  jumperCtx.beginPath();
  jumperCtx.roundRect(jumperPlayer.x, jumperPlayer.y, jumperPlayer.width, jumperPlayer.height, 7);
  jumperCtx.fill();
  jumperCtx.fillStyle = "#fff1d2";
  jumperCtx.fillRect(jumperPlayer.x + jumperPlayer.width * 0.18, jumperPlayer.y + 8, jumperPlayer.width * 0.64, 4);
  jumperCtx.fillStyle = "#30334e";
  jumperCtx.fillRect(jumperPlayer.x + jumperPlayer.width * 0.24, jumperPlayer.y + jumperPlayer.height * 0.42, 3, 3);
  jumperCtx.fillRect(jumperPlayer.x + jumperPlayer.width * 0.68, jumperPlayer.y + jumperPlayer.height * 0.42, 3, 3);
}

function jumperLoop(time) {
  if (!jumperRunning) return;
  const dt = Math.min(0.032, (time - jumperLastTime) / 1000);
  jumperLastTime = time;
  updateJumper(dt);
  drawJumper();
  if (jumperRunning) jumperAnimationId = requestAnimationFrame(jumperLoop);
}

function setJumperControl(control, pressed) {
  jumperControls[control] = pressed;
  document.getElementById(control === "left" ? "jumperLeft" : "jumperRight")
    .classList.toggle("pressed", pressed);
}

for (const [id, control] of [["jumperLeft", "left"], ["jumperRight", "right"]]) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setJumperControl(control, true);
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(eventName, () => setJumperControl(control, false));
  }
}

const jumperJumpButton = document.getElementById("jumperJump");
jumperJumpButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  jumperJumpButton.setPointerCapture(event.pointerId);
  jumperJumpButton.classList.add("pressed");
  jumperJump();
});
for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
  jumperJumpButton.addEventListener(eventName, () => jumperJumpButton.classList.remove("pressed"));
}

window.addEventListener("keydown", (event) => {
  if (!jumperRunning) return;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " ", "a", "A", "d", "D", "w", "W"].includes(event.key)) {
    event.preventDefault();
  }
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") setJumperControl("left", true);
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") setJumperControl("right", true);
  if (!event.repeat && ["ArrowUp", " ", "w", "W"].includes(event.key)) jumperJump();
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") setJumperControl("left", false);
  if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") setJumperControl("right", false);
});

window.addEventListener("blur", () => {
  setJumperControl("left", false);
  setJumperControl("right", false);
});
document.getElementById("jumperCard").addEventListener("click", () => {
  const unlocked = Number(localStorage.getItem("nightDriverJumperUnlocked") || 1);
  startJumper(Math.max(0, Math.min(unlocked, JUMPER_LEVELS.length) - 1));
});
jumperLevelSelect.addEventListener("change", () => {
  if (devModeEnabled) startJumper(Number(jumperLevelSelect.value));
});
document.getElementById("jumperHomeButton").addEventListener("click", () => {
  jumperRunning = false;
  cancelAnimationFrame(jumperAnimationId);
  setJumperControl("left", false);
  setJumperControl("right", false);
  jumperScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
jumperNextButton.addEventListener("click", () => {
  startJumper(jumperLevelIndex + 1 < JUMPER_LEVELS.length ? jumperLevelIndex + 1 : 0);
});
document.getElementById("jumperReplayButton").addEventListener("click", () => startJumper(jumperLevelIndex));
document.getElementById("jumperExitButton").addEventListener("click", () => {
  jumperComplete.classList.add("hidden");
  document.getElementById("jumperHomeButton").click();
});
document.getElementById("jumperShopButton").addEventListener("click", () => {
  jumperShopShouldResume = jumperRunning;
  jumperRunning = false;
  cancelAnimationFrame(jumperAnimationId);
  setJumperControl("left", false);
  setJumperControl("right", false);
  renderJumperShop();
  jumperShop.classList.remove("hidden");
});
document.getElementById("jumperShopClose").addEventListener("click", () => {
  jumperShop.classList.add("hidden");
  if (jumperShopShouldResume && !jumperComplete.classList.contains("hidden")) {
    jumperShopShouldResume = false;
    return;
  }
  if (jumperShopShouldResume) {
    jumperRunning = true;
    jumperLastTime = performance.now();
    jumperAnimationId = requestAnimationFrame(jumperLoop);
  }
  jumperShopShouldResume = false;
});
jumperCharacterList.addEventListener("click", (event) => {
  const action = event.target.closest("button[data-character-id]");
  if (!action) return;
  const character = jumperCharactersById.get(action.dataset.characterId);
  if (!character) return;

  if (!unlockedJumperCharacters.has(character.id)) {
    if (state.coins < character.price) return;
    changePitCoins(-character.price);
    unlockedJumperCharacters.add(character.id);
    localStorage.setItem(
      "nightDriverUnlockedJumperCharacters",
      [...unlockedJumperCharacters].join(","),
    );
  }
  selectedJumperCharacterId = character.id;
  localStorage.setItem("nightDriverSelectedJumperCharacter", character.id);
  renderJumperShop();
  drawJumper();
});
renderJumperShop();
window.addEventListener("resize", () => {
  if (!jumperScreen.classList.contains("hidden")) resizeJumper();
});

const slicksScreen = document.getElementById("slicksScreen");
const slicksCanvas = document.getElementById("slicksCanvas");
const slicksCtx = slicksCanvas.getContext("2d");
const slicksLapEl = document.getElementById("slicksLap");
const slicksPlaceEl = document.getElementById("slicksPlace");
const slicksSpeedEl = document.getElementById("slicksSpeed");
const slicksResults = document.getElementById("slicksResults");
const slicksResultTitle = document.getElementById("slicksResultTitle");
const slicksResultTime = document.getElementById("slicksResultTime");
const slicksTrackSelect = document.getElementById("slicksTrackSelect");
const slicksTrackDescription = document.getElementById("slicksTrackDescription");
const slicksShop = document.getElementById("slicksShop");
const slicksCarList = document.getElementById("slicksCarList");
const slicksJoystick = document.getElementById("slicksJoystick");
const SLICKS_LAPS = 3;
const slicksControls = { left: false, right: false, gas: false, brake: false };
let slicksJoystickX = 0;
let slicksJoystickY = 0;
const slicksTracks = [
  {
    name: "Sunset Oval",
    description: "A fast, wide oval with long sweeping turns.",
    shape: "oval",
    difficulty: 1,
    grass: "#185337",
    road: "#40404e",
    edge: "#f4c84e",
    line: "#ff5ab3",
  },
  {
    name: "Neon Switchback",
    description: "A winding course with quick direction changes.",
    shape: "switchback",
    difficulty: 2,
    grass: "#164942",
    road: "#3d4658",
    edge: "#64d9d2",
    line: "#f276d2",
  },
  {
    name: "Canyon Loop",
    description: "A tighter, uneven circuit through the desert.",
    shape: "canyon",
    difficulty: 3,
    grass: "#55402d",
    road: "#49414a",
    edge: "#e8b550",
    line: "#ff805a",
  },
  { name: "Harbor Sweep", description: "A gentle rolling route along the docks.", shape: "technical", difficulty: 4, lobes: 2, amplitude: 0.035, phase: 0.2, grass: "#205248", road: "#3d4651", edge: "#55d4c7", line: "#d991ff" },
  { name: "Pine Ridge", description: "Low hills begin to tighten the racing line.", shape: "technical", difficulty: 5, lobes: 2, amplitude: 0.05, phase: 0.8, grass: "#28543a", road: "#41464a", edge: "#a6dc70", line: "#f4c84e" },
  { name: "City Chicane", description: "Three sharper bends through the city.", shape: "technical", difficulty: 6, lobes: 3, amplitude: 0.055, phase: 1.1, grass: "#414153", road: "#343541", edge: "#f064a8", line: "#f5cf61" },
  { name: "Dust Devil", description: "A dusty course with stronger side-to-side turns.", shape: "technical", difficulty: 7, lobes: 3, amplitude: 0.07, phase: 2.1, grass: "#725333", road: "#50454a", edge: "#f2ae54", line: "#ff775e" },
  { name: "Moonlight Run", description: "A flowing night course with tighter curves.", shape: "technical", difficulty: 8, lobes: 3, amplitude: 0.085, phase: 0.5, grass: "#20374c", road: "#383c51", edge: "#71d9ea", line: "#c27cff" },
  { name: "Twin Peaks", description: "Four quick rises make it harder to hold the line.", shape: "technical", difficulty: 9, lobes: 4, amplitude: 0.08, phase: 1.6, grass: "#34543b", road: "#41464b", edge: "#85d970", line: "#f7d15b" },
  { name: "Night Shift", description: "A narrow-feeling rhythm of alternating bends.", shape: "technical", difficulty: 10, lobes: 4, amplitude: 0.095, phase: 0.4, grass: "#282b50", road: "#38384d", edge: "#8e83ff", line: "#f35cb4" },
  { name: "Redline Pass", description: "Fast curves and a more demanding racing line.", shape: "technical", difficulty: 11, lobes: 4, amplitude: 0.11, phase: 2.4, grass: "#614b36", road: "#443f46", edge: "#ff855a", line: "#ffe16a" },
  { name: "Electric Coast", description: "Five rolling sections test your steering timing.", shape: "technical", difficulty: 12, lobes: 5, amplitude: 0.105, phase: 0.7, grass: "#194a50", road: "#3a4653", edge: "#53e4d8", line: "#f17bd3" },
  { name: "Switchyard", description: "A busy sequence of tighter left-right transitions.", shape: "technical", difficulty: 13, lobes: 5, amplitude: 0.12, phase: 1.9, grass: "#385344", road: "#3f424a", edge: "#f2c450", line: "#69d8ff" },
  { name: "Viper Valley", description: "Five sharper bends with little time to settle.", shape: "technical", difficulty: 14, lobes: 5, amplitude: 0.135, phase: 2.8, grass: "#4b5030", road: "#414044", edge: "#bbdc5c", line: "#ff805b" },
  { name: "Turbine Turn", description: "Six fast kinks demand careful throttle control.", shape: "technical", difficulty: 15, lobes: 6, amplitude: 0.125, phase: 0.3, grass: "#284c55", road: "#3d434d", edge: "#58d8e6", line: "#f3a05b" },
  { name: "Blacktop Bend", description: "A punchy, uneven course with frequent turns.", shape: "technical", difficulty: 16, lobes: 6, amplitude: 0.145, phase: 1.4, grass: "#393744", road: "#373742", edge: "#f36aa9", line: "#ffce59" },
  { name: "Thunder Road", description: "Six strong swings and a crowded oil line.", shape: "technical", difficulty: 17, lobes: 6, amplitude: 0.16, phase: 2.3, grass: "#4b4d35", road: "#42424a", edge: "#f0bf50", line: "#f47e63" },
  { name: "Neon Spiral", description: "Seven rapid bends make this a serious test.", shape: "technical", difficulty: 18, lobes: 7, amplitude: 0.15, phase: 0.9, grass: "#343552", road: "#3b3d51", edge: "#a184ff", line: "#52e3d1" },
  { name: "Firetrail", description: "A jagged route with eight oil patches per lap.", shape: "technical", difficulty: 19, lobes: 7, amplitude: 0.165, phase: 2.6, grass: "#684336", road: "#4a4145", edge: "#ff7955", line: "#ffe06c" },
  { name: "Final Lap", description: "The toughest circuit: eight rapid bends and nine slicks.", shape: "technical", difficulty: 20, lobes: 8, amplitude: 0.17, phase: 0.4, grass: "#2b3c58", road: "#373b4c", edge: "#f4c84e", line: "#f45bb5" },
];
const slicksCars = [
  { id: "stock", name: "Stock Coupe", price: 0, color: "#ff625c", benefit: "Balanced and free", speed: 1, acceleration: 1, handling: 1, grip: 1 },
  { id: "turbo", name: "Turbo GT", price: 20, color: "#58d7ee", benefit: "More speed and acceleration", speed: 1.12, acceleration: 1.14, handling: 1, grip: 1.05 },
  { id: "rally", name: "Rally Coupe", price: 35, color: "#9ce16b", benefit: "Extra grip keeps you on track", speed: 1.06, acceleration: 1.08, handling: 1.04, grip: 1.42 },
  { id: "neon", name: "Neon V8", price: 55, color: "#d68aff", benefit: "Top speed with steady handling", speed: 1.2, acceleration: 1.12, handling: 1.08, grip: 1.25 },
];
const slicksCarsById = new Map(slicksCars.map((car) => [car.id, car]));
const unlockedSlicksCars = new Set(
  (localStorage.getItem("slicks80OwnedCars") || "stock")
    .split(",")
    .filter((id) => slicksCarsById.has(id)),
);
unlockedSlicksCars.add("stock");
let selectedSlicksCarId = localStorage.getItem("slicks80SelectedCar") || "stock";
if (!unlockedSlicksCars.has(selectedSlicksCarId)) selectedSlicksCarId = "stock";
let slicksTrackIndex = Math.max(
  0,
  Math.min(slicksTracks.length - 1, Number(localStorage.getItem("slicks80TrackIndex")) || 0),
);
let slicksTrackSamples = [];
let slicksTrackLength = 0;
let slicksTrackWidth = 0;
let slicksWorldSize = { width: 0, height: 0 };
let slicksOilPatches = [];
let slicksPlayer = {
  x: 0, y: 0, vx: 0, vy: 0, angle: 0, progress: 0, laps: 0,
  lastDistance: 0, spin: 0, collision: 0,
};
let slicksRivals = [];
let slicksRunning = false;
let slicksAnimationId = 0;
let slicksLastTime = 0;
let slicksElapsed = 0;
let slicksBestTime = Number(localStorage.getItem("slicks80BestTime")) || Infinity;

function slicksDimensions() {
  const width = slicksCanvas.clientWidth;
  const height = slicksCanvas.clientHeight;
  return {
    width,
    height,
    centerX: width / 2,
    centerY: height / 2,
    radiusX: width * 0.255,
    radiusY: height * 0.27,
  };
}

function slicksTrackPointAtAngle(angle, dimensions = slicksDimensions()) {
  const track = slicksTracks[slicksTrackIndex];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let x = cos;
  let y = sin;
  if (track.shape === "switchback") {
    x = cos + Math.sin(angle * 2) * 0.12;
    y = sin * 0.94 + Math.sin(angle * 3) * 0.045;
  } else if (track.shape === "canyon") {
    const bend = 0.78 + Math.cos(angle * 2) * 0.22;
    x = cos * bend;
    y = sin * (0.78 + Math.cos(angle * 2 + 0.6) * 0.22);
  } else if (track.shape === "technical") {
    const radius = 1 + track.amplitude * Math.sin(track.lobes * angle + track.phase);
    x = cos * radius;
    y = sin * radius;
  }
  return {
    x: dimensions.centerX + dimensions.radiusX * x,
    y: dimensions.centerY + dimensions.radiusY * y,
  };
}

function buildSlicksTrack() {
  const dimensions = slicksDimensions();
  const sampleCount = 320;
  slicksTrackSamples = [];
  slicksTrackLength = 0;
  slicksTrackWidth = Math.min(dimensions.width, dimensions.height) * 0.315;
  for (let index = 0; index < sampleCount; index++) {
    const point = slicksTrackPointAtAngle(index / sampleCount * Math.PI * 2, dimensions);
    if (index > 0) {
      const previous = slicksTrackSamples[index - 1];
      slicksTrackLength += Math.hypot(point.x - previous.x, point.y - previous.y);
    }
    slicksTrackSamples.push({ ...point, distance: slicksTrackLength });
  }
  const closing = slicksTrackSamples[0];
  const last = slicksTrackSamples[sampleCount - 1];
  slicksTrackLength += Math.hypot(closing.x - last.x, closing.y - last.y);
  for (let index = 0; index < sampleCount; index++) {
    const previous = slicksTrackSamples[(index - 1 + sampleCount) % sampleCount];
    const next = slicksTrackSamples[(index + 1) % sampleCount];
    const magnitude = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
    const tangentX = (next.x - previous.x) / magnitude;
    const tangentY = (next.y - previous.y) / magnitude;
    slicksTrackSamples[index].tangentX = tangentX;
    slicksTrackSamples[index].tangentY = tangentY;
    slicksTrackSamples[index].normalX = -tangentY;
    slicksTrackSamples[index].normalY = tangentX;
  }
  const patchCount = 3 + Math.floor((slicksTracks[slicksTrackIndex].difficulty - 1) / 3);
  slicksOilPatches = Array.from({ length: patchCount }, (_, index) => ({
    fraction: 0.08 + ((index + 0.5) / patchCount) * 0.84,
    offset: index % 2 === 0 ? -0.28 : 0.28,
    lap: -1,
  })).map((patch) => ({
    ...patch,
    distance: slicksTrackLength * patch.fraction,
    lateral: slicksTrackWidth * patch.offset,
  }));
}

function slicksTrackPointAtDistance(distance, lateral = 0) {
  if (!slicksTrackSamples.length) return { x: 0, y: 0, tangentX: 1, tangentY: 0 };
  const wrappedDistance = ((distance % slicksTrackLength) + slicksTrackLength) % slicksTrackLength;
  let low = 0;
  let high = slicksTrackSamples.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high + 1) / 2);
    if (slicksTrackSamples[middle].distance <= wrappedDistance) low = middle;
    else high = middle - 1;
  }
  const current = slicksTrackSamples[low];
  const next = slicksTrackSamples[(low + 1) % slicksTrackSamples.length];
  const nextDistance = low === slicksTrackSamples.length - 1
    ? slicksTrackLength
    : next.distance;
  const segmentLength = nextDistance - current.distance || 1;
  const amount = (wrappedDistance - current.distance) / segmentLength;
  const x = current.x + (next.x - current.x) * amount;
  const y = current.y + (next.y - current.y) * amount;
  const segmentMagnitude = Math.hypot(next.x - current.x, next.y - current.y) || 1;
  const tangentX = (next.x - current.x) / segmentMagnitude;
  const tangentY = (next.y - current.y) / segmentMagnitude;
  const normalX = -tangentY;
  const normalY = tangentX;
  return {
    x: x + normalX * lateral,
    y: y + normalY * lateral,
    tangentX,
    tangentY,
    distance: wrappedDistance,
  };
}

function projectSlicksPoint(x, y) {
  let bestDistanceSquared = Infinity;
  let closest = null;
  for (let index = 0; index < slicksTrackSamples.length; index++) {
    const start = slicksTrackSamples[index];
    const end = slicksTrackSamples[(index + 1) % slicksTrackSamples.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const segmentLengthSquared = dx * dx + dy * dy;
    const amount = Math.max(0, Math.min(1,
      ((x - start.x) * dx + (y - start.y) * dy) / segmentLengthSquared,
    ));
    const pointX = start.x + dx * amount;
    const pointY = start.y + dy * amount;
    const offsetX = x - pointX;
    const offsetY = y - pointY;
    const distanceSquared = offsetX * offsetX + offsetY * offsetY;
    if (distanceSquared >= bestDistanceSquared) continue;

    const segmentLength = Math.sqrt(segmentLengthSquared);
    const tangentX = dx / segmentLength;
    const tangentY = dy / segmentLength;
    closest = {
      distance: start.distance + segmentLength * amount,
      lateral: offsetX * -tangentY + offsetY * tangentX,
      tangentX,
      tangentY,
    };
    bestDistanceSquared = distanceSquared;
  }
  return closest;
}

function resizeSlicks() {
  const rect = slicksCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  slicksCanvas.width = Math.round(rect.width * dpr);
  slicksCanvas.height = Math.round(rect.height * dpr);
  slicksCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const oldWidth = slicksWorldSize.width;
  const oldHeight = slicksWorldSize.height;
  const oldLength = slicksTrackLength;
  buildSlicksTrack();
  if (oldWidth && oldHeight && slicksRunning && oldLength) {
    const scaleX = rect.width / oldWidth;
    const scaleY = rect.height / oldHeight;
    const scale = slicksTrackLength / oldLength;
    slicksPlayer.x *= scaleX;
    slicksPlayer.y *= scaleY;
    slicksPlayer.vx *= scaleX;
    slicksPlayer.vy *= scaleY;
    slicksPlayer.progress *= scale;
    slicksPlayer.lastDistance *= scale;
    for (const rival of slicksRivals) {
      rival.progress *= scale;
      rival.speed *= scale;
      rival.offset *= slicksTrackWidth / (Math.min(oldWidth, oldHeight) * 0.315);
    }
  } else if (!slicksRunning) {
    const start = slicksTrackPointAtDistance(0);
    slicksPlayer.x = start.x;
    slicksPlayer.y = start.y;
    slicksPlayer.angle = Math.atan2(start.tangentY, start.tangentX);
  }
  slicksWorldSize = { width: rect.width, height: rect.height };
  drawSlicks();
}

function updateSlicksHud() {
  slicksLapEl.textContent = `${Math.min(SLICKS_LAPS, slicksPlayer.laps + 1)} / ${SLICKS_LAPS}`;
  const place = 1 + slicksRivals.filter((rival) => rival.progress > slicksPlayer.progress).length;
  playSound(place === 1 ? "win" : "lose");
  slicksPlaceEl.textContent = `${place} / 4`;
  slicksSpeedEl.textContent = String(Math.round(Math.hypot(slicksPlayer.vx, slicksPlayer.vy) * 0.62));
}

function openSlicksTrackSelect() {
  cancelAnimationFrame(slicksAnimationId);
  slicksRunning = false;
  slicksRivals = [];
  slicksResults.classList.add("hidden");
  slicksTrackSelect.classList.remove("hidden");
  slicksScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  void slicksCanvas.offsetHeight;
  resizeSlicks();
  renderSlicksTrackChoices();
}

function renderSlicksTrackChoices() {
  const choices = document.querySelector(".slicks-track-choices");
  choices.replaceChildren();
  slicksTracks.forEach((track, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.trackIndex = String(index);
    button.classList.toggle("selected", index === slicksTrackIndex);
    button.setAttribute("aria-pressed", String(index === slicksTrackIndex));
    button.textContent = `${String(index + 1).padStart(2, "0")} · ${track.name}`;
    choices.append(button);
  });
  const track = slicksTracks[slicksTrackIndex];
  slicksTrackDescription.textContent = `Difficulty ${track.difficulty} of ${slicksTracks.length} · ${track.description}`;
}

function renderSlicksShop() {
  slicksCarList.replaceChildren();
  for (const car of slicksCars) {
    const unlocked = unlockedSlicksCars.has(car.id);
    const selected = car.id === selectedSlicksCarId;
    const card = document.createElement("article");
    card.className = "slicks-car-card";

    const swatch = document.createElement("span");
    swatch.className = "slicks-car-swatch";
    swatch.style.backgroundColor = car.color;
    swatch.style.color = car.color;
    swatch.setAttribute("aria-hidden", "true");

    const copy = document.createElement("span");
    copy.className = "slicks-car-copy";
    const name = document.createElement("strong");
    name.textContent = car.name;
    const benefit = document.createElement("span");
    benefit.textContent = car.benefit;
    copy.append(name, benefit);

    const action = document.createElement("button");
    action.type = "button";
    action.dataset.slicksCarId = car.id;
    action.disabled = selected || (!unlocked && state.coins < car.price);
    action.textContent = selected
      ? "Selected"
      : unlocked ? "Choose" : `Buy · ${car.price}`;
    card.append(swatch, copy, action);
    slicksCarList.append(card);
  }
}

function selectSlicksTrack(index) {
  slicksTrackIndex = Math.max(0, Math.min(index, slicksTracks.length - 1));
  localStorage.setItem("slicks80TrackIndex", String(slicksTrackIndex));
  renderSlicksTrackChoices();
  resizeSlicks();
}

function startSlicks() {
  cancelAnimationFrame(slicksAnimationId);
  playSound("start");
  buildSlicksTrack();
  const start = slicksTrackPointAtDistance(0);
  slicksPlayer = {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    angle: Math.atan2(start.tangentY, start.tangentX),
    progress: 0,
    laps: 0,
    lastDistance: 0,
    spin: 0,
    collision: 0,
  };
  const maxSpeed = Math.min(slicksCanvas.clientWidth, slicksCanvas.clientHeight) * 0.66;
  const rivalSpeed = 0.46 + (slicksTracks[slicksTrackIndex].difficulty - 1) * 0.018;
  slicksRivals = [
    { name: "Violet", progress: slicksTrackLength * 0.12, speed: maxSpeed * rivalSpeed, offset: -slicksTrackWidth * 0.22, color: "#b16cff" },
    { name: "Cyan", progress: slicksTrackLength * 0.4, speed: maxSpeed * (rivalSpeed + 0.04), offset: 0, color: "#56e0d1" },
    { name: "Gold", progress: slicksTrackLength * 0.68, speed: maxSpeed * (rivalSpeed + 0.08), offset: slicksTrackWidth * 0.22, color: "#ffcc54" },
  ];
  for (const patch of slicksOilPatches) patch.lap = -1;
  Object.keys(slicksControls).forEach((control) => { slicksControls[control] = false; });
  document.querySelectorAll(".slicks-controls button").forEach((button) => button.classList.remove("pressed"));
  resetSlicksJoystick();
  slicksElapsed = 0;
  slicksRunning = true;
  slicksResults.classList.add("hidden");
  slicksTrackSelect.classList.add("hidden");
  slicksScreen.classList.remove("hidden");
  homeScreen.classList.add("hidden");
  slicksWorldSize = { width: slicksCanvas.clientWidth, height: slicksCanvas.clientHeight };
  updateSlicksHud();
  slicksLastTime = performance.now();
  slicksAnimationId = requestAnimationFrame(slicksLoop);
}

function finishSlicksRace() {
  slicksRunning = false;
  cancelAnimationFrame(slicksAnimationId);
  Object.keys(slicksControls).forEach((control) => { slicksControls[control] = false; });
  document.querySelectorAll(".slicks-controls button").forEach((button) => button.classList.remove("pressed"));
  resetSlicksJoystick();
  const place = 1 + slicksRivals.filter((rival) => rival.progress > slicksPlayer.progress).length;
  const reward = place === 1 ? 15 : place === 2 ? 10 : place === 3 ? 5 : 0;
  if (reward > 0) changePitCoins(reward);
  slicksResultTitle.textContent = place === 1 ? "You won!" : `You placed ${place}${place === 2 ? "nd" : place === 3 ? "rd" : "th"}`;
  const time = formatSlicksTime(slicksElapsed);
  let record = "";
  if (place === 1 && slicksElapsed < slicksBestTime) {
    slicksBestTime = slicksElapsed;
    localStorage.setItem("slicks80BestTime", String(slicksBestTime));
    record = " · New record!";
  }
  slicksResultTime.textContent = reward
    ? `Race time ${time} · +${reward} Pit Coins${record}`
    : `Race time ${time} · 4th place: no coins`;
  slicksResults.classList.remove("hidden");
  drawSlicks();
}

function formatSlicksTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
}

function updateSlicks(dt) {
  slicksElapsed += dt;
  const steering = Math.max(-1, Math.min(1,
    Number(slicksControls.right) - Number(slicksControls.left) + slicksJoystickX,
  ));
  const car = slicksCarsById.get(selectedSlicksCarId);
  slicksPlayer.spin = Math.max(0, slicksPlayer.spin - dt);
  slicksPlayer.collision = Math.max(0, slicksPlayer.collision - dt);
  const speed = Math.hypot(slicksPlayer.vx, slicksPlayer.vy);
  const turnRate = (0.45 + Math.min(1, speed / 180) * 1.5) * car.handling;
  slicksPlayer.angle += steering * turnRate * dt;
  if (slicksPlayer.spin > 0) {
    slicksPlayer.angle += Math.sin(slicksElapsed * 32) * dt * 1.1;
  }

  const beforeMove = projectSlicksPoint(slicksPlayer.x, slicksPlayer.y);
  const offTrack = Math.abs(beforeMove.lateral) > slicksTrackWidth * 0.5;
  if (slicksControls.gas || slicksJoystickY < -0.18) {
    const acceleration = Math.min(slicksCanvas.clientWidth, slicksCanvas.clientHeight) *
      (offTrack ? 0.68 : 1) * car.acceleration;
    slicksPlayer.vx += Math.cos(slicksPlayer.angle) * acceleration * dt;
    slicksPlayer.vy += Math.sin(slicksPlayer.angle) * acceleration * dt;
  }
  const drag = Math.exp(-(offTrack ? 1.1 : 0.18) * dt);
  slicksPlayer.vx *= drag;
  slicksPlayer.vy *= drag;
  if (slicksControls.brake || slicksJoystickY > 0.18) {
    slicksPlayer.vx *= Math.exp(-2.4 * dt);
    slicksPlayer.vy *= Math.exp(-2.4 * dt);
  }
  const headingX = Math.cos(slicksPlayer.angle);
  const headingY = Math.sin(slicksPlayer.angle);
  const forwardSpeed = slicksPlayer.vx * headingX + slicksPlayer.vy * headingY;
  const lateralSpeed = -slicksPlayer.vx * headingY + slicksPlayer.vy * headingX;
  const grip = Math.exp(-(offTrack ? 1.5 : 5.5) * car.grip * dt);
  slicksPlayer.vx = headingX * forwardSpeed - headingY * lateralSpeed * grip;
  slicksPlayer.vy = headingY * forwardSpeed + headingX * lateralSpeed * grip;
  const maxSpeed = Math.min(slicksCanvas.clientWidth, slicksCanvas.clientHeight) * 0.72 * car.speed;
  const updatedSpeed = Math.hypot(slicksPlayer.vx, slicksPlayer.vy);
  if (updatedSpeed > maxSpeed) {
    const scale = maxSpeed / updatedSpeed;
    slicksPlayer.vx *= scale;
    slicksPlayer.vy *= scale;
  }
  slicksPlayer.x += slicksPlayer.vx * dt;
  slicksPlayer.y += slicksPlayer.vy * dt;

  const previousDistance = slicksPlayer.lastDistance;
  const projection = projectSlicksPoint(slicksPlayer.x, slicksPlayer.y);
  let distanceDelta = projection.distance - previousDistance;
  if (distanceDelta > slicksTrackLength / 2) distanceDelta -= slicksTrackLength;
  if (distanceDelta < -slicksTrackLength / 2) distanceDelta += slicksTrackLength;
  if (
    distanceDelta > 0 &&
    slicksPlayer.progress > slicksTrackLength * 0.8 &&
    previousDistance > slicksTrackLength * 0.85 &&
    projection.distance < slicksTrackLength * 0.15
  ) {
    slicksPlayer.laps += 1;
  } else if (
    distanceDelta < 0 &&
    slicksPlayer.laps > 0 &&
    previousDistance < slicksTrackLength * 0.15 &&
    projection.distance > slicksTrackLength * 0.85
  ) {
    slicksPlayer.laps -= 1;
  }
  slicksPlayer.progress = Math.max(0, slicksPlayer.progress + distanceDelta);
  slicksPlayer.lastDistance = projection.distance;

  for (const rival of slicksRivals) rival.progress += rival.speed * dt;

  for (const patch of slicksOilPatches) {
    const distanceDifference = Math.abs(projection.distance - patch.distance);
    const wrappedDifference = Math.min(distanceDifference, slicksTrackLength - distanceDifference);
    if (
      patch.lap !== slicksPlayer.laps &&
      wrappedDifference < slicksTrackLength * 0.012 &&
      Math.abs(projection.lateral - patch.lateral) < slicksTrackWidth * 0.24
    ) {
      patch.lap = slicksPlayer.laps;
      slicksPlayer.spin = 0.5;
      playSound("impact");
      slicksPlayer.vx *= 0.72;
      slicksPlayer.vy *= 0.72;
      break;
    }
  }

  if (slicksPlayer.collision === 0) {
    for (const rival of slicksRivals) {
      const rivalPoint = slicksTrackPointAtDistance(rival.progress, rival.offset);
      if (Math.hypot(slicksPlayer.x - rivalPoint.x, slicksPlayer.y - rivalPoint.y) < slicksTrackWidth * 0.5) {
        slicksPlayer.vx *= 0.75;
        slicksPlayer.vy *= 0.75;
        slicksPlayer.collision = 0.8;
        playSound("impact");
        break;
      }
    }
  }

  updateSlicksHud();
  const finishLine = SLICKS_LAPS * slicksTrackLength;
  if (slicksPlayer.laps >= SLICKS_LAPS) {
    finishSlicksRace();
  } else if (slicksRivals.some((rival) => rival.progress >= finishLine)) {
    finishSlicksRace();
  }
}

function drawSlicksCar(x, y, angle, color, player = false) {
  const dimensions = slicksDimensions();
  const carWidth = Math.max(12, dimensions.width * 0.05);
  const carLength = carWidth * 1.55;

  slicksCtx.save();
  slicksCtx.translate(x, y);
  slicksCtx.rotate(angle + Math.PI / 2);
  slicksCtx.shadowColor = color;
  slicksCtx.shadowBlur = player ? 12 : 5;
  slicksCtx.fillStyle = "#14131a";
  slicksCtx.fillRect(-carWidth * 0.62, -carLength * 0.42, carWidth * 1.24, carLength * 0.84);
  slicksCtx.fillStyle = color;
  slicksCtx.beginPath();
  slicksCtx.roundRect(-carWidth / 2, -carLength / 2, carWidth, carLength, carWidth * 0.3);
  slicksCtx.fill();
  slicksCtx.shadowBlur = 0;
  slicksCtx.fillStyle = player ? "#fff0bc" : "rgba(255,255,255,0.82)";
  slicksCtx.fillRect(-carWidth * 0.31, -carLength * 0.23, carWidth * 0.62, carLength * 0.2);
  slicksCtx.fillStyle = "#ff5268";
  slicksCtx.fillRect(-carWidth * 0.33, carLength * 0.31, carWidth * 0.22, carLength * 0.08);
  slicksCtx.fillRect(carWidth * 0.11, carLength * 0.31, carWidth * 0.22, carLength * 0.08);
  slicksCtx.restore();
}

function drawSlicks() {
  const dimensions = slicksDimensions();
  const { width, height, centerX, centerY } = dimensions;
  if (!width || !height) return;

  const track = slicksTracks[slicksTrackIndex];
  const halfWidth = slicksTrackWidth / 2;
  slicksCtx.fillStyle = track.grass;
  slicksCtx.fillRect(0, 0, width, height);
  slicksCtx.fillStyle = "rgba(130,226,122,0.08)";
  for (let y = 0; y < height; y += 24) {
    slicksCtx.fillRect(0, y, width, 11);
  }

  slicksCtx.beginPath();
  for (const [index, point] of slicksTrackSamples.entries()) {
    const x = point.x + point.normalX * halfWidth;
    const y = point.y + point.normalY * halfWidth;
    if (index === 0) slicksCtx.moveTo(x, y);
    else slicksCtx.lineTo(x, y);
  }
  for (let index = slicksTrackSamples.length - 1; index >= 0; index--) {
    const point = slicksTrackSamples[index];
    slicksCtx.lineTo(point.x - point.normalX * halfWidth, point.y - point.normalY * halfWidth);
  }
  slicksCtx.closePath();
  slicksCtx.fillStyle = track.edge;
  slicksCtx.fill();
  slicksCtx.beginPath();
  for (const [index, point] of slicksTrackSamples.entries()) {
    const x = point.x + point.normalX * (halfWidth - 3);
    const y = point.y + point.normalY * (halfWidth - 3);
    if (index === 0) slicksCtx.moveTo(x, y);
    else slicksCtx.lineTo(x, y);
  }
  for (let index = slicksTrackSamples.length - 1; index >= 0; index--) {
    const point = slicksTrackSamples[index];
    slicksCtx.lineTo(point.x - point.normalX * (halfWidth - 3), point.y - point.normalY * (halfWidth - 3));
  }
  slicksCtx.closePath();
  slicksCtx.fillStyle = track.road;
  slicksCtx.fill();

  slicksCtx.strokeStyle = "rgba(255,255,255,0.42)";
  slicksCtx.lineWidth = 2;
  for (const offset of [-halfWidth + 3, halfWidth - 3]) {
    slicksCtx.beginPath();
    for (const [index, point] of slicksTrackSamples.entries()) {
      const x = point.x + point.normalX * offset;
      const y = point.y + point.normalY * offset;
      if (index === 0) slicksCtx.moveTo(x, y);
      else slicksCtx.lineTo(x, y);
    }
    slicksCtx.closePath();
    slicksCtx.stroke();
  }

  slicksCtx.beginPath();
  for (const [index, point] of slicksTrackSamples.entries()) {
    if (index === 0) slicksCtx.moveTo(point.x, point.y);
    else slicksCtx.lineTo(point.x, point.y);
  }
  slicksCtx.closePath();
  slicksCtx.strokeStyle = "rgba(255,255,255,0.46)";
  slicksCtx.lineWidth = 1.5;
  slicksCtx.setLineDash([7, 9]);
  slicksCtx.stroke();
  slicksCtx.setLineDash([]);

  for (const patch of slicksOilPatches) {
    const point = slicksTrackPointAtDistance(patch.distance, patch.lateral);
    const oilRadius = Math.max(7, width * 0.022);
    slicksCtx.save();
    slicksCtx.translate(point.x, point.y);
    slicksCtx.rotate(Math.atan2(point.tangentY, point.tangentX));
    slicksCtx.fillStyle = "#171822";
    slicksCtx.beginPath();
    slicksCtx.ellipse(0, 0, oilRadius * 1.4, oilRadius, 0.4, 0, Math.PI * 2);
    slicksCtx.fill();
    slicksCtx.strokeStyle = "rgba(184,115,255,0.6)";
    slicksCtx.lineWidth = 1;
    slicksCtx.beginPath();
    slicksCtx.ellipse(0, 0, oilRadius * 0.65, oilRadius * 0.45, -0.5, 0, Math.PI * 2);
    slicksCtx.stroke();
    slicksCtx.restore();
  }

  const start = slicksTrackSamples[0];
  slicksCtx.strokeStyle = "#f5f0df";
  slicksCtx.lineWidth = 7;
  slicksCtx.setLineDash([5, 5]);
  slicksCtx.beginPath();
  slicksCtx.moveTo(start.x - start.normalX * halfWidth, start.y - start.normalY * halfWidth);
  slicksCtx.lineTo(start.x + start.normalX * halfWidth, start.y + start.normalY * halfWidth);
  slicksCtx.stroke();
  slicksCtx.setLineDash([]);

  for (const rival of slicksRivals) {
    const point = slicksTrackPointAtDistance(rival.progress, rival.offset);
    drawSlicksCar(point.x, point.y, Math.atan2(point.tangentY, point.tangentX), rival.color);
  }
  drawSlicksCar(
    slicksPlayer.x,
    slicksPlayer.y,
    slicksPlayer.angle,
    slicksCarsById.get(selectedSlicksCarId).color,
    true,
  );

  slicksCtx.fillStyle = "#fff3c9";
  slicksCtx.font = "900 10px ui-monospace, monospace";
  slicksCtx.textAlign = "center";
  slicksCtx.fillText(track.name.toUpperCase(), centerX, centerY);
}

function slicksLoop(time) {
  if (!slicksRunning) return;
  const dt = Math.min(0.04, (time - slicksLastTime) / 1000);
  slicksLastTime = time;
  updateSlicks(dt);
  drawSlicks();
  if (slicksRunning) slicksAnimationId = requestAnimationFrame(slicksLoop);
}

function setSlicksControl(control, pressed) {
  slicksControls[control] = pressed;
  const button = document.getElementById(`slicks${control[0].toUpperCase()}${control.slice(1)}`);
  if (button) button.classList.toggle("pressed", pressed);
}

for (const control of Object.keys(slicksControls)) {
  const button = document.getElementById(`slicks${control[0].toUpperCase()}${control.slice(1)}`);
  if (!button) continue;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setSlicksControl(control, true);
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(eventName, () => setSlicksControl(control, false));
  }
}

function moveSlicksJoystick(event) {
  const rect = slicksJoystick.getBoundingClientRect();
  const knob = slicksJoystick.querySelector(".slicks-joystick-knob");
  const radius = Math.max(1, (Math.min(rect.width, rect.height) - knob.offsetWidth) / 2 - 5);
  let x = event.clientX - (rect.left + rect.width / 2);
  let y = event.clientY - (rect.top + rect.height / 2);
  const distance = Math.hypot(x, y);
  if (distance > radius) {
    x *= radius / distance;
    y *= radius / distance;
  }
  slicksJoystickX = x / radius;
  slicksJoystickY = y / radius;
  slicksJoystick.style.setProperty("--joystick-x", `${x}px`);
  slicksJoystick.style.setProperty("--joystick-y", `${y}px`);
}

function resetSlicksJoystick() {
  slicksJoystickX = 0;
  slicksJoystickY = 0;
  slicksJoystick.classList.remove("pressed");
  slicksJoystick.style.setProperty("--joystick-x", "0px");
  slicksJoystick.style.setProperty("--joystick-y", "0px");
}

slicksJoystick.addEventListener("pointerdown", (event) => {
  if (!slicksRunning) return;
  event.preventDefault();
  slicksJoystick.setPointerCapture(event.pointerId);
  slicksJoystick.classList.add("pressed");
  moveSlicksJoystick(event);
});
slicksJoystick.addEventListener("pointermove", (event) => {
  if (slicksRunning && slicksJoystick.hasPointerCapture(event.pointerId)) moveSlicksJoystick(event);
});
for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
  slicksJoystick.addEventListener(eventName, resetSlicksJoystick);
}

window.addEventListener("keydown", (event) => {
  if (!slicksRunning) return;
  const keys = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "gas", w: "gas", W: "gas",
    ArrowDown: "brake", s: "brake", S: "brake",
  };
  const control = keys[event.key];
  if (!control) return;
  event.preventDefault();
  setSlicksControl(control, true);
});

window.addEventListener("keyup", (event) => {
  const keys = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "gas", w: "gas", W: "gas",
    ArrowDown: "brake", s: "brake", S: "brake",
  };
  if (keys[event.key]) setSlicksControl(keys[event.key], false);
});

window.addEventListener("blur", () => {
  for (const control of Object.keys(slicksControls)) setSlicksControl(control, false);
  resetSlicksJoystick();
});
document.getElementById("slicksCard").addEventListener("click", openSlicksTrackSelect);
document.querySelector(".slicks-track-choices").addEventListener("click", (event) => {
  const choice = event.target.closest("button[data-track-index]");
  if (choice) selectSlicksTrack(Number(choice.dataset.trackIndex));
});
document.getElementById("slicksStartButton").addEventListener("click", startSlicks);
document.getElementById("slicksTrackBack").addEventListener("click", () => {
  document.getElementById("slicksHomeButton").click();
});
document.getElementById("slicksTrackShopButton").addEventListener("click", () => {
  renderSlicksShop();
  slicksShop.classList.remove("hidden");
});
document.getElementById("slicksResultsShopButton").addEventListener("click", () => {
  renderSlicksShop();
  slicksShop.classList.remove("hidden");
});
document.getElementById("slicksShopClose").addEventListener("click", () => {
  slicksShop.classList.add("hidden");
});
document.getElementById("slicksShopBack").addEventListener("click", () => {
  slicksShop.classList.add("hidden");
});
slicksCarList.addEventListener("click", (event) => {
  const action = event.target.closest("button[data-slicks-car-id]");
  if (!action) return;
  const car = slicksCarsById.get(action.dataset.slicksCarId);
  if (!car) return;

  if (!unlockedSlicksCars.has(car.id)) {
    if (state.coins < car.price) return;
    changePitCoins(-car.price);
    unlockedSlicksCars.add(car.id);
    localStorage.setItem("slicks80OwnedCars", [...unlockedSlicksCars].join(","));
  }
  selectedSlicksCarId = car.id;
  localStorage.setItem("slicks80SelectedCar", car.id);
  renderSlicksShop();
  drawSlicks();
});
renderSlicksShop();
document.getElementById("slicksReplay").addEventListener("click", startSlicks);
document.getElementById("slicksHomeButton").addEventListener("click", () => {
  slicksRunning = false;
  cancelAnimationFrame(slicksAnimationId);
  slicksTrackSelect.classList.add("hidden");
  slicksScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
document.getElementById("slicksExitButton").addEventListener("click", () => {
  slicksResults.classList.add("hidden");
  document.getElementById("slicksHomeButton").click();
});
window.addEventListener("resize", () => {
  if (!slicksScreen.classList.contains("hidden")) resizeSlicks();
});

const mazeScreen = document.getElementById("mazeScreen");
const mazeCanvas = document.getElementById("mazeCanvas");
const mazeCtx = mazeCanvas.getContext("2d");
const mazeJoystick = document.getElementById("mazeJoystick");
const mazeJoystickKnob = document.getElementById("mazeJoystickKnob");
const mazeCoinCount = document.getElementById("mazeCoinCount");
const mazeMessage = document.getElementById("mazeMessage");
const mazeHealthValue = document.getElementById("mazeHealthValue");
const mazeHealthBar = document.getElementById("mazeHealthBar");
const mazeHealthTrack = mazeHealthBar.parentElement;
const mazeShop = document.getElementById("mazeShop");
const mazeShopItems = document.getElementById("mazeShopItems");
const mazeGameOver = document.getElementById("mazeGameOver");
const mazeAttackButton = document.getElementById("mazeAttackButton");
const mazeLightsOutPrompt = document.getElementById("mazeLightsOutPrompt");
const mazeLightsOutCountdown = document.getElementById("mazeLightsOutCountdown");
const MAZE_SIZE = 17;
const MAZE_ITEM_PRICES = { flashlight: 8, gun: 18, ammo: 4, knife: 6, medkit: 10 };
const MAZE_MONSTER_TYPES = ["stalker", "crawler", "wailer"];
const mazeInput = { x: 0, y: 0 };
const mazeKeys = new Set();
const mazeChunks = new Map();
let mazePlayer = { x: 1.5, y: 1.5, angle: 0, pitch: 0 };
let mazeHealth = 100;
let mazeInventory = loadMazeInventory();
let mazeCollected = 0;
let mazeRunning = false;
let mazeShopWasRunning = false;
let mazeAttackCooldown = 0;
let mazeAttackFlash = 0;
let mazeLightsOutCooldown = 0;
let mazeLightsOutTime = 0;
let mazeLightsOutActive = false;
let mazeHunterSpawned = false;
let mazeLastTime = 0;
let mazeAnimationId = 0;
let mazeLookPointer = null;
let mazeLookLast = null;
let mazeLookStart = null;
let mazeJoystickPointer = null;

function loadMazeInventory() {
  const saved = localStorage.getItem("mazeOfDoomInventory");
  if (!saved) return { flashlight: false, flashlightOn: false, gun: false, ammo: 0, knife: false, medkits: 0, weapon: null };
  try {
    const inventory = JSON.parse(saved);
    const flashlight = inventory.flashlight === true;
    const gun = inventory.gun === true;
    const knife = inventory.knife === true;
    return {
      flashlight,
      flashlightOn: flashlight && inventory.flashlightOn === true,
      gun,
      ammo: Number.isSafeInteger(inventory.ammo) ? Math.max(0, inventory.ammo) : 0,
      knife,
      medkits: Number.isSafeInteger(inventory.medkits) ? Math.max(0, inventory.medkits) : 0,
      weapon: inventory.weapon === "gun" && gun || inventory.weapon === "knife" && knife
        ? inventory.weapon
        : null,
    };
  } catch (error) {
    console.error("Could not load Maze of Doom inventory:", error);
    return { flashlight: false, flashlightOn: false, gun: false, ammo: 0, knife: false, medkits: 0, weapon: null };
  }
}

function saveMazeInventory() {
  localStorage.setItem("mazeOfDoomInventory", JSON.stringify(mazeInventory));
}

function mazeShuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [items[index], items[swap]] = [items[swap], items[index]];
  }
  return items;
}

function mazeChunkKey(x, y) {
  return `${x},${y}`;
}

function createMazeChunk(chunkX, chunkY) {
  const map = Array.from({ length: MAZE_SIZE }, () => Array(MAZE_SIZE).fill(1));
  const stack = [[1, 1]];
  map[1][1] = 0;

  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const choices = mazeShuffle([[2, 0], [-2, 0], [0, 2], [0, -2]])
      .filter(([dx, dy]) => {
        const nextX = x + dx;
        const nextY = y + dy;
        return nextX > 0 && nextX < MAZE_SIZE - 1 &&
          nextY > 0 && nextY < MAZE_SIZE - 1 &&
          map[nextY][nextX] === 1;
      });

    if (!choices.length) {
      stack.pop();
      continue;
    }

    const [dx, dy] = choices[0];
    map[y + dy / 2][x + dx / 2] = 0;
    map[y + dy][x + dx] = 0;
    stack.push([x + dx, y + dy]);
  }

  map[8][0] = 0;
  map[8][1] = 0;
  map[8][15] = 0;
  map[8][16] = 0;
  map[0][8] = 0;
  map[1][8] = 0;
  map[15][8] = 0;
  map[16][8] = 0;

  const doorCells = [];
  for (let y = 1; y < MAZE_SIZE - 1; y += 1) {
    for (let x = 1; x < MAZE_SIZE - 1; x += 1) {
      if (map[y][x] !== 0 || x < 3 || x > 13 || y < 3 || y > 13) continue;
      if (chunkX === 0 && chunkY === 0 && x < 4 && y < 4) continue;
      doorCells.push({ x, y });
    }
  }

  mazeShuffle(doorCells);
  const placedDoors = [];
  for (const { x, y } of doorCells) {
    if (placedDoors.some((door) => Math.abs(door.x - x) + Math.abs(door.y - y) < 3)) continue;
    map[y][x] = 4;
    placedDoors.push({ x, y });
    if (placedDoors.length === 2) break;
  }

  const passages = [];
  for (let y = 1; y < MAZE_SIZE - 1; y += 1) {
    for (let x = 1; x < MAZE_SIZE - 1; x += 1) {
      if (map[y][x] === 0) passages.push({ x: x + 0.5, y: y + 0.5 });
    }
  }
  const coins = mazeShuffle(passages).slice(0, 8).map((coin) => ({ ...coin, collected: false }));
  const monsterPassages = passages.filter(({ x, y }) =>
    chunkX !== 0 || chunkY !== 0 || Math.hypot(x - 1.5, y - 1.5) > 6);
  const monsters = mazeShuffle(monsterPassages)
    .slice(0, monsterPassages.length ? 1 + Number(Math.random() < 0.35) : 0)
    .map(({ x, y }) => ({
      x: chunkX * MAZE_SIZE + x,
      y: chunkY * MAZE_SIZE + y,
      type: MAZE_MONSTER_TYPES[Math.floor(Math.random() * MAZE_MONSTER_TYPES.length)],
      health: 2,
      attackTimer: 0.6,
      pathTimer: 0,
      path: [],
    }));
  return { chunkX, chunkY, map, coins, monsters };
}

function ensureMazeChunk(chunkX, chunkY) {
  const key = mazeChunkKey(chunkX, chunkY);
  if (!mazeChunks.has(key)) mazeChunks.set(key, createMazeChunk(chunkX, chunkY));
  return mazeChunks.get(key);
}

function ensureMazeChunksAroundPlayer() {
  const chunkX = Math.floor(mazePlayer.x / MAZE_SIZE);
  const chunkY = Math.floor(mazePlayer.y / MAZE_SIZE);
  for (let y = chunkY - 1; y <= chunkY + 1; y += 1) {
    for (let x = chunkX - 1; x <= chunkX + 1; x += 1) ensureMazeChunk(x, y);
  }
}

function nearbyMazeCoins() {
  const chunkX = Math.floor(mazePlayer.x / MAZE_SIZE);
  const chunkY = Math.floor(mazePlayer.y / MAZE_SIZE);
  const coins = [];
  for (let y = chunkY - 1; y <= chunkY + 1; y += 1) {
    for (let x = chunkX - 1; x <= chunkX + 1; x += 1) {
      const chunk = ensureMazeChunk(x, y);
      for (const coin of chunk.coins) {
        coins.push({
          x: x * MAZE_SIZE + coin.x,
          y: y * MAZE_SIZE + coin.y,
          collected: coin.collected,
          coin,
        });
      }
    }
  }
  return coins;
}

function nearbyMazeMonsters() {
  const chunkX = Math.floor(mazePlayer.x / MAZE_SIZE);
  const chunkY = Math.floor(mazePlayer.y / MAZE_SIZE);
  const monsters = [];
  for (let y = chunkY - 1; y <= chunkY + 1; y += 1) {
    for (let x = chunkX - 1; x <= chunkX + 1; x += 1) {
      monsters.push(...ensureMazeChunk(x, y).monsters);
    }
  }
  return monsters;
}

function resizeMaze() {
  const rect = mazeCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  mazeCanvas.width = Math.round(rect.width * dpr);
  mazeCanvas.height = Math.round(rect.height * dpr);
  mazeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (mazeRunning) drawMaze();
}

function startMaze() {
  playSound("start");
  mazeScreen.classList.remove("hidden");
  mazeGameOver.classList.add("hidden");
  mazeShop.classList.add("hidden");
  mazePlayer = { x: 1.5, y: 1.5, angle: 0, pitch: 0 };
  mazeChunks.clear();
  mazeCollected = 0;
  mazeHealth = 100;
  mazeAttackCooldown = 0;
  mazeLightsOutCooldown = 18 + Math.random() * 22;
  mazeLightsOutTime = 0;
  mazeLightsOutActive = false;
  mazeHunterSpawned = false;
  mazeLightsOutPrompt.classList.add("hidden");
  mazeScreen.classList.remove("lights-out");
  updateMazeHealth();
  ensureMazeChunksAroundPlayer();
  resizeMaze();
  mazeInput.x = 0;
  mazeInput.y = 0;
  mazeKeys.clear();
  setMazeMessage("Endless maze · Tap a door to open it");
  mazeCoinCount.textContent = "0";
  resetMazeJoystick();
  mazeRunning = true;
  mazeLastTime = performance.now();
  mazeAnimationId = requestAnimationFrame(mazeLoop);
}

function stopMaze() {
  mazeRunning = false;
  cancelAnimationFrame(mazeAnimationId);
  mazeShop.classList.add("hidden");
  mazeGameOver.classList.add("hidden");
  mazeKeys.clear();
  mazeLookPointer = null;
  mazeLookStart = null;
  mazeJoystickPointer = null;
  mazeInput.x = 0;
  mazeInput.y = 0;
  resetMazeJoystick();
}

function mazeCell(x, y) {
  const chunkX = Math.floor(x / MAZE_SIZE);
  const chunkY = Math.floor(y / MAZE_SIZE);
  const localX = x - chunkX * MAZE_SIZE;
  const localY = y - chunkY * MAZE_SIZE;
  return ensureMazeChunk(chunkX, chunkY).map[localY][localX];
}

function setMazeCell(x, y, value) {
  const chunkX = Math.floor(x / MAZE_SIZE);
  const chunkY = Math.floor(y / MAZE_SIZE);
  const localX = x - chunkX * MAZE_SIZE;
  const localY = y - chunkY * MAZE_SIZE;
  ensureMazeChunk(chunkX, chunkY).map[localY][localX] = value;
}

function mazeCanWalk(x, y) {
  return mazeCell(Math.floor(x), Math.floor(y)) === 0;
}

function collectMazeCoins() {
  for (const { x, y, collected, coin } of nearbyMazeCoins()) {
    if (collected || Math.hypot(x - mazePlayer.x, y - mazePlayer.y) > 0.34) continue;
    coin.collected = true;
    playSound("coin");
    mazeCollected += 1;
    changePitCoins(1);
    mazeCoinCount.textContent = String(mazeCollected);
    setMazeMessage(`Coin collected · ${mazeCollected} found`);
  }
}

function updateMazeHealth() {
  mazeHealthValue.textContent = `${mazeHealth}%`;
  mazeHealthBar.style.width = `${mazeHealth}%`;
  mazeHealthBar.classList.toggle("is-low", mazeHealth <= 35);
  mazeHealthTrack.setAttribute("aria-valuenow", String(mazeHealth));
}

function damageMazePlayer(amount) {
  if (!mazeRunning) return;
  playSound("damage");
  mazeHealth = Math.max(0, mazeHealth - amount);
  updateMazeHealth();
  if (mazeHealth === 0) {
    mazeRunning = false;
    mazeKeys.clear();
    mazeInput.x = 0;
    mazeInput.y = 0;
    mazeGameOver.classList.remove("hidden");
    setMazeMessage("Your run is over · Restart to try again");
  } else {
    setMazeMessage(`Monster attack · ${mazeHealth}% health remaining`);
  }
}

function findMazeMonsterPath(monster) {
  const startX = Math.floor(monster.x);
  const startY = Math.floor(monster.y);
  const goalX = Math.floor(mazePlayer.x);
  const goalY = Math.floor(mazePlayer.y);
  if (startX === goalX && startY === goalY) return [];

  const startKey = `${startX},${startY}`;
  const goalKey = `${goalX},${goalY}`;
  const queue = [[startX, startY]];
  const previous = new Map([[startKey, null]]);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let goalFound = false;
  for (let head = 0; head < queue.length && head < 700; head += 1) {
    const [x, y] = queue[head];
    for (const [dx, dy] of directions) {
      const nextX = x + dx;
      const nextY = y + dy;
      const key = `${nextX},${nextY}`;
      if (previous.has(key) || !mazeCanWalk(nextX + 0.5, nextY + 0.5)) continue;
      previous.set(key, `${x},${y}`);
      if (key === goalKey) {
        goalFound = true;
        break;
      }
      queue.push([nextX, nextY]);
    }
    if (goalFound) break;
  }
  if (!goalFound) return [];

  const path = [];
  let key = goalKey;
  while (key !== startKey) {
    const [x, y] = key.split(",").map(Number);
    path.push({ x: x + 0.5, y: y + 0.5 });
    key = previous.get(key);
  }
  return path.reverse();
}

function updateMazeMonsters(dt) {
  for (const monster of nearbyMazeMonsters()) {
    if (monster.health <= 0) continue;
    const distance = Math.hypot(mazePlayer.x - monster.x, mazePlayer.y - monster.y);
    monster.attackTimer -= dt;
    if (distance < 0.7) {
      if (monster.attackTimer <= 0) {
        damageMazePlayer(monster.isHunter ? 24 : 10);
        monster.attackTimer = monster.isHunter ? 0.55 : 1.1;
      }
      continue;
    }
    if (distance > 22) continue;
    monster.pathTimer -= dt;
    if (monster.pathTimer <= 0) {
      monster.path = findMazeMonsterPath(monster);
      monster.pathTimer = 0.5;
    }
    const target = monster.path[0];
    if (!target) continue;
    const targetDistance = Math.hypot(target.x - monster.x, target.y - monster.y);
    if (targetDistance < 0.1) {
      monster.path.shift();
      continue;
    }
    const speed = monster.isHunter ? 3.35 : monster.type === "crawler" ? 0.9 : 0.72;
    const step = Math.min(targetDistance, speed * dt);
    const moveX = (target.x - monster.x) / targetDistance * step;
    const moveY = (target.y - monster.y) / targetDistance * step;
    if (mazeCanWalk(monster.x + moveX, monster.y)) monster.x += moveX;
    if (mazeCanWalk(monster.x, monster.y + moveY)) monster.y += moveY;
  }
}

function updateMaze(dt) {
  mazeAttackCooldown = Math.max(0, mazeAttackCooldown - dt);
  mazeAttackFlash = Math.max(0, mazeAttackFlash - dt);
  updateMazeLightsOut(dt);
  const forward = Math.max(-1, Math.min(1,
    -mazeInput.y + Number(mazeKeys.has("w") || mazeKeys.has("arrowup")) -
      Number(mazeKeys.has("s") || mazeKeys.has("arrowdown"))));
  const strafe = Math.max(-1, Math.min(1,
    mazeInput.x + Number(mazeKeys.has("d")) - Number(mazeKeys.has("a"))));
  if (mazeKeys.has("arrowleft")) mazePlayer.angle -= dt * 1.9;
  if (mazeKeys.has("arrowright")) mazePlayer.angle += dt * 1.9;

  const magnitude = Math.hypot(forward, strafe);
  if (magnitude > 0.08) {
    const speed = 2.45 * Math.min(1, magnitude);
    const moveX = (Math.cos(mazePlayer.angle) * forward - Math.sin(mazePlayer.angle) * strafe) * speed * dt;
    const moveY = (Math.sin(mazePlayer.angle) * forward + Math.cos(mazePlayer.angle) * strafe) * speed * dt;
    const radius = 0.2;
    if (mazeCanWalk(mazePlayer.x + moveX + Math.sign(moveX) * radius, mazePlayer.y)) mazePlayer.x += moveX;
    if (mazeCanWalk(mazePlayer.x, mazePlayer.y + moveY + Math.sign(moveY) * radius)) mazePlayer.y += moveY;
    collectMazeCoins();
  }

  ensureMazeChunksAroundPlayer();
  updateMazeMonsters(dt);
}

function spawnMazeHunter() {
  const playerChunkX = Math.floor(mazePlayer.x / MAZE_SIZE);
  const playerChunkY = Math.floor(mazePlayer.y / MAZE_SIZE);
  const currentChunk = ensureMazeChunk(playerChunkX, playerChunkY);
  const candidates = [];
  for (let y = 1; y < MAZE_SIZE - 1; y += 1) {
    for (let x = 1; x < MAZE_SIZE - 1; x += 1) {
      if (currentChunk.map[y][x] !== 0) continue;
      const worldX = playerChunkX * MAZE_SIZE + x + 0.5;
      const worldY = playerChunkY * MAZE_SIZE + y + 0.5;
      const distance = Math.hypot(worldX - mazePlayer.x, worldY - mazePlayer.y);
      if (distance > 6) candidates.push({ x: worldX, y: worldY, distance });
    }
  }
  const spawn = candidates[Math.floor(Math.random() * candidates.length)];
  if (!spawn) return;
  currentChunk.monsters.push({
    x: spawn.x,
    y: spawn.y,
    type: "hunter",
    isHunter: true,
    health: Infinity,
    attackTimer: 0.4,
    pathTimer: 0,
    path: [],
  });
  mazeHunterSpawned = true;
  mazeScreen.classList.remove("lights-out");
  mazeLightsOutPrompt.classList.add("hidden");
  setMazeMessage("Something is hunting you · Run");
}

function updateMazeLightsOut(dt) {
  if (mazeHunterSpawned) return;
  if (!mazeLightsOutActive) {
    mazeLightsOutCooldown -= dt;
    if (mazeLightsOutCooldown > 0) return;
    mazeLightsOutActive = true;
    playSound("warning");
    mazeLightsOutTime = 3;
    mazeLightsOutPrompt.classList.remove("hidden");
    mazeScreen.classList.add("lights-out");
  }

  mazeLightsOutTime -= dt;
  mazeLightsOutCountdown.textContent = String(Math.max(0, Math.ceil(mazeLightsOutTime)));
  if (mazeLightsOutTime > 0) return;

  mazeLightsOutActive = false;
  mazeLightsOutPrompt.classList.add("hidden");
  mazeScreen.classList.remove("lights-out");
  if (mazeInventory.flashlightOn) {
    spawnMazeHunter();
  } else {
    mazeLightsOutCooldown = 32 + Math.random() * 30;
    setMazeMessage("You stayed in the dark · Keep moving");
  }
}

function setMazeMessage(message) {
  if (mazeMessage.textContent !== message) mazeMessage.textContent = message;
}

function useMazeMedkit() {
  if (mazeInventory.medkits <= 0) {
    setMazeMessage("No med-kits carried · Buy one in the shop");
    return false;
  }
  if (mazeHealth >= 100) {
    setMazeMessage("Health is already full");
    return false;
  }
  mazeInventory.medkits -= 1;
  mazeHealth = Math.min(100, mazeHealth + 50);
  updateMazeHealth();
  saveMazeInventory();
  renderMazeShop();
  setMazeMessage(`Med-kit used · ${mazeHealth}% health`);
  return true;
}

function renderMazeShop() {
  if (!mazeShopItems) return;
  for (const button of mazeShopItems.querySelectorAll("[data-maze-item]")) {
    const item = button.dataset.mazeItem;
    const status = button.querySelector("span:last-child");
    if (item === "flashlight") {
      status.textContent = mazeInventory.flashlight
        ? mazeInventory.flashlightOn ? "On · tap to turn off" : "Owned · tap to turn on"
        : `${MAZE_ITEM_PRICES.flashlight} Pit Coins`;
      button.disabled = !mazeInventory.flashlight && state.coins < MAZE_ITEM_PRICES.flashlight;
    } else if (item === "gun") {
      status.textContent = mazeInventory.gun
        ? mazeInventory.weapon === "gun" ? "Equipped" : "Owned · equip"
        : `${MAZE_ITEM_PRICES.gun} Pit Coins`;
      button.disabled = !mazeInventory.gun && state.coins < MAZE_ITEM_PRICES.gun;
    } else if (item === "ammo") {
      status.textContent = `+5 rounds · ${MAZE_ITEM_PRICES.ammo} coins · ${mazeInventory.ammo} left`;
      button.disabled = !mazeInventory.gun || state.coins < MAZE_ITEM_PRICES.ammo;
    } else if (item === "knife") {
      status.textContent = mazeInventory.knife
        ? mazeInventory.weapon === "knife" ? "Equipped" : "Owned · equip"
        : `${MAZE_ITEM_PRICES.knife} Pit Coins`;
      button.disabled = !mazeInventory.knife && state.coins < MAZE_ITEM_PRICES.knife;
    } else if (item === "medkit") {
      status.textContent = mazeInventory.medkits > 0
        ? `Use · +50 health · ${mazeInventory.medkits} left`
        : `Restores 50 health · ${MAZE_ITEM_PRICES.medkit} coins`;
      button.disabled = mazeInventory.medkits === 0 && state.coins < MAZE_ITEM_PRICES.medkit;
    }
  }
  mazeAttackButton.textContent = mazeInventory.weapon === "gun"
    ? `Fire · ${mazeInventory.ammo}`
    : mazeInventory.weapon === "knife" ? "Knife" : "Attack";
}

function purchaseMazeItem(item) {
  if (item === "flashlight" && mazeInventory.flashlight) {
    mazeInventory.flashlightOn = !mazeInventory.flashlightOn;
    setMazeMessage(`Flashlight ${mazeInventory.flashlightOn ? "on" : "off"}`);
  } else if (item === "gun" && mazeInventory.gun) {
    mazeInventory.weapon = "gun";
    setMazeMessage("Gun equipped · Aim with the center of the screen");
  } else if (item === "knife" && mazeInventory.knife) {
    mazeInventory.weapon = "knife";
    setMazeMessage("Knife equipped · Get close to attack");
  } else if (item === "medkit" && mazeInventory.medkits > 0) {
    useMazeMedkit();
  } else {
    const price = MAZE_ITEM_PRICES[item];
    if (!price || state.coins < price) return;
    if (item === "flashlight") {
      mazeInventory.flashlight = true;
      mazeInventory.flashlightOn = true;
      setMazeMessage("Flashlight purchased · Light up the maze");
    } else if (item === "gun") {
      mazeInventory.gun = true;
      mazeInventory.weapon = "gun";
      setMazeMessage("Gun purchased · Buy ammunition to fire");
    } else if (item === "ammo" && mazeInventory.gun) {
      mazeInventory.ammo += 5;
      setMazeMessage("Gun ammunition purchased · 5 rounds added");
    } else if (item === "knife") {
      mazeInventory.knife = true;
      mazeInventory.weapon = "knife";
      setMazeMessage("Knife purchased · Get close to attack");
    } else if (item === "medkit") {
      mazeInventory.medkits += 1;
      setMazeMessage("Med-kit purchased · Use it to restore 50 health");
    } else {
      return;
    }
    changePitCoins(-price);
  }
  saveMazeInventory();
  renderMazeShop();
}

function mazeHasLineOfSight(monster, distance) {
  const steps = Math.ceil(Math.max(0, distance - 0.25) / 0.12);
  for (let index = 1; index <= steps; index += 1) {
    const travel = Math.min(distance - 0.25, index * 0.12);
    if (!mazeCanWalk(
      mazePlayer.x + Math.cos(mazePlayer.angle) * travel,
      mazePlayer.y + Math.sin(mazePlayer.angle) * travel,
    )) return false;
  }
  return Math.hypot(mazePlayer.x - monster.x, mazePlayer.y - monster.y) <= distance + 0.25;
}

function attackMazeMonster() {
  if (!mazeRunning) return;
  const weapon = mazeInventory.weapon;
  if (!weapon) {
    setMazeMessage("Visit the shop to buy a knife or gun");
    return;
  }
  if (weapon === "gun" && mazeInventory.ammo <= 0) {
    setMazeMessage("Out of ammunition · Buy more in the shop");
    return;
  }
  if (mazeAttackCooldown > 0) return;
  mazeAttackCooldown = weapon === "gun" ? 0.32 : 0.55;
  playSound("attack");
  if (weapon === "gun") {
    mazeInventory.ammo -= 1;
    mazeAttackFlash = 0.1;
    saveMazeInventory();
    renderMazeShop();
  }

  const range = weapon === "gun" ? 16 : 1.55;
  let targetMonster = null;
  let targetDistance = range;
  for (const monster of nearbyMazeMonsters()) {
    if (monster.health <= 0) continue;
    const distance = Math.hypot(mazePlayer.x - monster.x, mazePlayer.y - monster.y);
    if (distance >= targetDistance) continue;
    const angle = Math.atan2(monster.y - mazePlayer.y, monster.x - mazePlayer.x);
    const angleDifference = Math.atan2(
      Math.sin(angle - mazePlayer.angle),
      Math.cos(angle - mazePlayer.angle),
    );
    if (Math.abs(angleDifference) > Math.atan2(0.38, distance)) continue;
    if (!mazeHasLineOfSight(monster, distance)) continue;
    targetMonster = monster;
    targetDistance = distance;
  }

  if (!targetMonster) {
    setMazeMessage(weapon === "gun" ? "Shot fired · No monster in your sights" : "Knife missed · Get closer and aim");
    return;
  }
  if (targetMonster.isHunter) {
    setMazeMessage("It cannot be killed · Run");
    return;
  }
  targetMonster.health -= 1;
  if (targetMonster.health <= 0) {
    playSound("clear");
    setMazeMessage("Monster defeated");
  } else {
    setMazeMessage("Monster hit · Keep attacking");
  }
}

function tapMazeDoor(clientX, clientY) {
  const rect = mazeCanvas.getBoundingClientRect();
  const screenX = clientX - rect.left;
  const screenY = clientY - rect.top;
  if (screenX < 0 || screenX > rect.width || screenY < 0 || screenY > rect.height) return;
  const cameraX = 2 * screenX / rect.width - 1;
  const dirX = Math.cos(mazePlayer.angle);
  const dirY = Math.sin(mazePlayer.angle);
  const rayX = dirX - dirY * 0.72 * cameraX;
  const rayY = dirY + dirX * 0.72 * cameraX;
  let mapX = Math.floor(mazePlayer.x);
  let mapY = Math.floor(mazePlayer.y);
  const deltaX = Math.abs(1 / (rayX || 0.00001));
  const deltaY = Math.abs(1 / (rayY || 0.00001));
  const stepX = rayX < 0 ? -1 : 1;
  const stepY = rayY < 0 ? -1 : 1;
  let sideX = (rayX < 0 ? mazePlayer.x - mapX : mapX + 1 - mazePlayer.x) * deltaX;
  let sideY = (rayY < 0 ? mazePlayer.y - mapY : mapY + 1 - mazePlayer.y) * deltaY;
  let side = 0;
  let cell = 0;
  let distance = 0;

  for (let steps = 0; steps < 32; steps += 1) {
    if (sideX < sideY) {
      distance = sideX;
      sideX += deltaX;
      mapX += stepX;
      side = 0;
    } else {
      distance = sideY;
      sideY += deltaY;
      mapY += stepY;
      side = 1;
    }
    cell = mazeCell(mapX, mapY);
    if (cell > 0) break;
  }

  if (cell !== 4 || distance > 8) return;
  const wallDistance = Math.max(0.08, distance);
  let wallU = side === 0
    ? mazePlayer.y + wallDistance * rayY
    : mazePlayer.x + wallDistance * rayX;
  wallU -= Math.floor(wallU);
  if ((side === 0 && rayX > 0) || (side === 1 && rayY < 0)) wallU = 1 - wallU;

  const horizon = rect.height * 0.49 + mazePlayer.pitch * rect.height;
  const wallHeight = Math.min(rect.height * 3, rect.height / wallDistance);
  const wallTop = horizon - wallHeight / 2;
  if (wallU <= 0.1 || wallU >= 0.9 ||
      screenY < wallTop + wallHeight * 0.06 ||
      screenY > wallTop + wallHeight * 0.94) return;

  setMazeCell(mapX, mapY, 0);
  setMazeMessage("Door opened · Keep exploring");
}

function drawMazeDoorStrip(x, columnWidth, wallTop, wallHeight, wallU) {
  const outerLeft = wallU > 0.1 && wallU < 0.9;
  if (!outerLeft) return;
  mazeCtx.fillStyle = "#30241b";
  mazeCtx.fillRect(x, wallTop, columnWidth, wallHeight);
  if (wallU < 0.16 || wallU > 0.84) {
    mazeCtx.fillStyle = "#211a16";
  } else if (wallU < 0.22 || wallU > 0.78) {
    mazeCtx.fillStyle = "#67452d";
  } else {
    const grain = Math.sin(wallU * 130) * 7;
    mazeCtx.fillStyle = `rgb(${69 + grain}, ${47 + grain * 0.5}, 32)`;
  }
  mazeCtx.fillRect(x, wallTop + wallHeight * 0.04, columnWidth, wallHeight * 0.92);
  const slat = Math.abs((wallU * 12) % 1);
  if (slat < 0.1) {
    mazeCtx.fillStyle = "rgba(12, 9, 8, 0.45)";
    mazeCtx.fillRect(x, wallTop + wallHeight * 0.08, columnWidth, wallHeight * 0.84);
  }
  if (wallU > 0.72 && wallU < 0.75) {
    mazeCtx.fillStyle = "#e0b75e";
    mazeCtx.fillRect(x, wallTop + wallHeight * 0.52, columnWidth, Math.max(2, wallHeight * 0.035));
  }
}

function drawMazeCoinSprites(width, height, horizon, depthBuffer, resolution) {
  const dirX = Math.cos(mazePlayer.angle);
  const dirY = Math.sin(mazePlayer.angle);
  const planeX = -dirY * 0.72;
  const planeY = dirX * 0.72;
  const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
  const visibleCoins = nearbyMazeCoins()
    .filter((coin) => !coin.collected)
    .map((coin) => ({ ...coin, distance: Math.hypot(coin.x - mazePlayer.x, coin.y - mazePlayer.y) }))
    .filter(({ distance }) => distance < 10)
    .sort((a, b) => b.distance - a.distance);

  for (const coin of visibleCoins) {
    const relativeX = coin.x - mazePlayer.x;
    const relativeY = coin.y - mazePlayer.y;
    const transformX = inverseDeterminant * (dirY * relativeX - dirX * relativeY);
    const transformY = inverseDeterminant * (-planeY * relativeX + planeX * relativeY);
    if (transformY <= 0.08) continue;
    const screenX = Math.floor((width / 2) * (1 + transformX / transformY));
    if (screenX < 0 || screenX >= width) continue;
    const column = Math.min(resolution - 1, Math.max(0, Math.floor(screenX / width * resolution)));
    if (depthBuffer[column] < transformY) continue;

    const size = Math.min(height * 0.3, height / transformY * 0.25);
    const centerY = horizon + height / transformY * 0.18;
    mazeCtx.save();
    mazeCtx.shadowColor = "#f5bd3f";
    mazeCtx.shadowBlur = Math.min(18, size * 0.65);
    mazeCtx.fillStyle = "#f4c754";
    mazeCtx.beginPath();
    mazeCtx.ellipse(screenX, centerY, Math.max(2, size * 0.31), Math.max(3, size * 0.43), 0.2, 0, Math.PI * 2);
    mazeCtx.fill();
    mazeCtx.shadowBlur = 0;
    mazeCtx.strokeStyle = "#fff2a1";
    mazeCtx.lineWidth = Math.max(1, size * 0.055);
    mazeCtx.beginPath();
    mazeCtx.ellipse(screenX, centerY, Math.max(1, size * 0.19), Math.max(2, size * 0.31), 0.2, 0, Math.PI * 2);
    mazeCtx.stroke();
    mazeCtx.restore();
  }
}

function drawMazeMonsterSprites(width, height, horizon, depthBuffer, resolution) {
  const dirX = Math.cos(mazePlayer.angle);
  const dirY = Math.sin(mazePlayer.angle);
  const planeX = -dirY * 0.72;
  const planeY = dirX * 0.72;
  const inverseDeterminant = 1 / (planeX * dirY - dirX * planeY);
  const visibleMonsters = nearbyMazeMonsters()
    .filter((monster) => monster.health > 0)
    .map((monster) => ({ ...monster, distance: Math.hypot(monster.x - mazePlayer.x, monster.y - mazePlayer.y) }))
    .filter(({ distance }) => distance < 15)
    .sort((a, b) => b.distance - a.distance);

  for (const monster of visibleMonsters) {
    const relativeX = monster.x - mazePlayer.x;
    const relativeY = monster.y - mazePlayer.y;
    const transformX = inverseDeterminant * (dirY * relativeX - dirX * relativeY);
    const transformY = inverseDeterminant * (-planeY * relativeX + planeX * relativeY);
    if (transformY <= 0.08) continue;
    const screenX = Math.floor((width / 2) * (1 + transformX / transformY));
    if (screenX < 0 || screenX >= width) continue;
    const column = Math.min(resolution - 1, Math.max(0, Math.floor(screenX / width * resolution)));
    if (depthBuffer[column] < transformY) continue;

    const sizeScale = monster.type === "crawler" ? 0.72 : monster.isHunter ? 1.15 : 1;
    const size = Math.min(height * 0.68, height / transformY * 0.68) * sizeScale;
    const centerY = horizon + height / transformY * 0.18;
    mazeCtx.save();
    mazeCtx.shadowColor = monster.isHunter ? "#ff1428" : "#8c171a";
    mazeCtx.shadowBlur = Math.min(26, size * (monster.isHunter ? 0.22 : 0.12));
    mazeCtx.fillStyle = monster.isHunter ? "#09080b" : "#171416";
    mazeCtx.beginPath();
    mazeCtx.ellipse(
      screenX,
      centerY + size * 0.08,
      size * (monster.type === "crawler" ? 0.42 : 0.31),
      size * (monster.type === "crawler" ? 0.2 : 0.4),
      monster.type === "crawler" ? -0.08 : 0,
      0,
      Math.PI * 2,
    );
    mazeCtx.fill();
    mazeCtx.shadowBlur = 0;
    mazeCtx.strokeStyle = monster.isHunter ? "#0b090d" : "#1d191b";
    mazeCtx.lineWidth = Math.max(2, size * 0.055);
    mazeCtx.lineCap = "round";
    mazeCtx.beginPath();
    if (monster.type === "crawler") {
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 3; leg += 1) {
          const startX = screenX + side * size * 0.22;
          const startY = centerY + size * (0.12 + leg * 0.06);
          mazeCtx.moveTo(startX, startY);
          mazeCtx.lineTo(startX + side * size * (0.3 + leg * 0.04), startY + size * 0.12);
          mazeCtx.lineTo(startX + side * size * (0.36 + leg * 0.04), startY + size * 0.2);
        }
      }
    } else {
      for (const side of [-1, 1]) {
        mazeCtx.moveTo(screenX + side * size * 0.22, centerY - size * 0.08);
        mazeCtx.lineTo(screenX + side * size * (monster.isHunter ? 0.53 : 0.44), centerY + size * 0.22);
        mazeCtx.lineTo(screenX + side * size * 0.48, centerY + size * 0.34);
      }
    }
    mazeCtx.stroke();
    mazeCtx.fillStyle = monster.type === "wailer" ? "#282326" : "#211b1b";
    mazeCtx.beginPath();
    mazeCtx.ellipse(
      screenX,
      centerY - size * (monster.type === "crawler" ? 0.1 : 0.24),
      size * (monster.type === "wailer" ? 0.15 : 0.19),
      size * (monster.type === "wailer" ? 0.22 : 0.17),
      0,
      0,
      Math.PI * 2,
    );
    mazeCtx.fill();
    mazeCtx.fillStyle = monster.isHunter ? "#ff172d" : monster.type === "wailer" ? "#e4d7c8" : "#f04436";
    const eyeY = centerY - size * (monster.type === "crawler" ? 0.12 : 0.25);
    const eyeX = monster.type === "wailer" ? size * 0.055 : size * 0.075;
    mazeCtx.shadowColor = mazeCtx.fillStyle;
    mazeCtx.shadowBlur = Math.min(20, size * 0.15);
    mazeCtx.beginPath();
    mazeCtx.ellipse(screenX - eyeX, eyeY, Math.max(1.5, size * 0.03), Math.max(2, size * 0.035), 0, 0, Math.PI * 2);
    mazeCtx.ellipse(screenX + eyeX, eyeY, Math.max(1.5, size * 0.03), Math.max(2, size * 0.035), 0, 0, Math.PI * 2);
    mazeCtx.fill();
    mazeCtx.shadowBlur = 0;
    if (monster.type === "stalker" || monster.isHunter) {
      mazeCtx.strokeStyle = monster.isHunter ? "#09080b" : "#211b1b";
      mazeCtx.lineWidth = Math.max(2, size * 0.045);
      mazeCtx.beginPath();
      mazeCtx.moveTo(screenX - size * 0.1, eyeY - size * 0.08);
      mazeCtx.lineTo(screenX - size * 0.2, eyeY - size * 0.3);
      mazeCtx.moveTo(screenX + size * 0.1, eyeY - size * 0.08);
      mazeCtx.lineTo(screenX + size * 0.2, eyeY - size * 0.3);
      mazeCtx.stroke();
    } else if (monster.type === "wailer") {
      mazeCtx.fillStyle = "#080709";
      mazeCtx.beginPath();
      mazeCtx.ellipse(screenX, eyeY + size * 0.11, size * 0.045, size * 0.09, 0, 0, Math.PI * 2);
      mazeCtx.fill();
    }
    mazeCtx.restore();
  }
}

function drawMaze() {
  const width = mazeCanvas.clientWidth;
  const height = mazeCanvas.clientHeight;
  if (!width || !height) return;

  const resolution = Math.min(360, Math.max(180, Math.floor(width * 0.8)));
  const horizon = height * 0.49 + mazePlayer.pitch * height;
  const ceiling = mazeCtx.createLinearGradient(0, 0, 0, horizon);
  ceiling.addColorStop(0, "#05070a");
  ceiling.addColorStop(1, "#161613");
  mazeCtx.fillStyle = ceiling;
  mazeCtx.fillRect(0, 0, width, horizon);
  const floor = mazeCtx.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, "#25231d");
  floor.addColorStop(0.35, "#161612");
  floor.addColorStop(1, "#080909");
  mazeCtx.fillStyle = floor;
  mazeCtx.fillRect(0, horizon, width, height - horizon);

  const dirX = Math.cos(mazePlayer.angle);
  const dirY = Math.sin(mazePlayer.angle);
  const planeX = -dirY * 0.72;
  const planeY = dirX * 0.72;
  const depthBuffer = new Float32Array(resolution);

  for (let column = 0; column < resolution; column += 1) {
    const cameraX = 2 * column / resolution - 1;
    const rayX = dirX + planeX * cameraX;
    const rayY = dirY + planeY * cameraX;
    let mapX = Math.floor(mazePlayer.x);
    let mapY = Math.floor(mazePlayer.y);
    const deltaX = Math.abs(1 / (rayX || 0.00001));
    const deltaY = Math.abs(1 / (rayY || 0.00001));
    const stepX = rayX < 0 ? -1 : 1;
    const stepY = rayY < 0 ? -1 : 1;
    let sideX = (rayX < 0 ? mazePlayer.x - mapX : mapX + 1 - mazePlayer.x) * deltaX;
    let sideY = (rayY < 0 ? mazePlayer.y - mapY : mapY + 1 - mazePlayer.y) * deltaY;
    let side = 0;
    let cell = 0;
    let steps = 0;
    while (steps++ < 64) {
      if (sideX < sideY) {
        sideX += deltaX;
        mapX += stepX;
        side = 0;
      } else {
        sideY += deltaY;
        mapY += stepY;
        side = 1;
      }
      cell = mazeCell(mapX, mapY);
      if (cell > 0) break;
    }

    let distance = side === 0 ? sideX - deltaX : sideY - deltaY;
    distance = Math.max(0.08, distance);
    depthBuffer[column] = distance;
    let wallU = side === 0
      ? mazePlayer.y + distance * rayY
      : mazePlayer.x + distance * rayX;
    wallU -= Math.floor(wallU);
    if ((side === 0 && rayX > 0) || (side === 1 && rayY < 0)) wallU = 1 - wallU;

    const wallHeight = Math.min(height * 3, height / distance);
    const wallTop = horizon - wallHeight / 2;
    const worldWall = mazeCell(mapX, mapY);
    const shade = Math.max(0.18, 1 / (1 + distance * 0.24)) * (side ? 0.74 : 1);
    const stone = Math.sin(wallU * 84) > 0.92 ? 0.78 : 1;
    const brightness = Math.round(shade * stone * 100);
    const screenX = column * width / resolution;
    const columnWidth = width / resolution + 1;

    if (worldWall === 4) {
      mazeCtx.save();
      mazeCtx.globalAlpha = shade;
      drawMazeDoorStrip(screenX, columnWidth, wallTop, wallHeight, wallU);
      mazeCtx.restore();
    } else {
      mazeCtx.fillStyle = `rgb(${Math.round(brightness * 0.77)}, ${Math.round(brightness * 0.79)}, ${Math.round(brightness * 0.75)})`;
      mazeCtx.fillRect(screenX, wallTop, columnWidth, wallHeight);
      const mortar = Math.abs((wallU * 5 + Math.floor(mapY / 2) % 2 * 0.5) % 1 - 0.5);
      if (mortar < 0.035) {
        mazeCtx.fillStyle = `rgba(8, 9, 9, ${0.22 + (1 - shade) * 0.35})`;
        mazeCtx.fillRect(screenX, wallTop, columnWidth, wallHeight);
      }
      if (wallU > 0.28 && wallU < 0.31) {
        mazeCtx.fillStyle = `rgba(4, 5, 6, ${0.18 + (1 - shade) * 0.35})`;
        mazeCtx.fillRect(screenX, wallTop + wallHeight * 0.2, columnWidth, wallHeight * 0.42);
      }
    }
  }

  drawMazeCoinSprites(width, height, horizon, depthBuffer, resolution);
  drawMazeMonsterSprites(width, height, horizon, depthBuffer, resolution);

  const lightX = width * (0.5 - Math.sin(mazePlayer.angle) * 0.05);
  const flashlightOn = mazeInventory.flashlightOn;
  const darkness = mazeCtx.createRadialGradient(
    lightX, height * 0.55, height * (flashlightOn ? 0.04 : 0.02),
    lightX, height * 0.55, Math.max(width, height) * 0.78,
  );
  darkness.addColorStop(0, `rgba(0, 0, 0, ${flashlightOn ? 0.08 : 0.72})`);
  darkness.addColorStop(0.3, `rgba(0, 0, 0, ${flashlightOn ? 0.38 : 0.84})`);
  darkness.addColorStop(1, "rgba(0, 0, 0, 0.94)");
  mazeCtx.fillStyle = darkness;
  mazeCtx.fillRect(0, 0, width, height);
  if (flashlightOn) {
    const beam = mazeCtx.createRadialGradient(
      lightX, height * 0.55, height * 0.02,
      lightX, height * 0.55, width * 0.42,
    );
    beam.addColorStop(0, "rgba(244, 211, 145, 0.16)");
    beam.addColorStop(0.45, "rgba(190, 160, 108, 0.06)");
    beam.addColorStop(1, "rgba(0, 0, 0, 0)");
    mazeCtx.fillStyle = beam;
    mazeCtx.fillRect(0, 0, width, height);
  }

  if (mazeAttackFlash > 0) {
    mazeCtx.fillStyle = `rgba(255, 202, 132, ${mazeAttackFlash * 1.8})`;
    mazeCtx.fillRect(width * 0.44, height * 0.63, width * 0.12, height * 0.2);
  }
}

function mazeLoop(time) {
  if (!mazeRunning) return;
  const dt = Math.min(0.04, (time - mazeLastTime) / 1000);
  mazeLastTime = time;
  updateMaze(dt);
  drawMaze();
  if (mazeRunning) mazeAnimationId = requestAnimationFrame(mazeLoop);
}

function openMazeShop() {
  if (!mazeRunning) return;
  mazeShopWasRunning = true;
  mazeRunning = false;
  cancelAnimationFrame(mazeAnimationId);
  renderMazeShop();
  mazeShop.classList.remove("hidden");
}

function closeMazeShop() {
  mazeShop.classList.add("hidden");
  if (mazeShopWasRunning && mazeHealth > 0) {
    mazeRunning = true;
    mazeLastTime = performance.now();
    mazeAnimationId = requestAnimationFrame(mazeLoop);
  }
  mazeShopWasRunning = false;
}

function resetMazeJoystick() {
  mazeJoystickKnob.style.left = "50%";
  mazeJoystickKnob.style.top = "50%";
}

function updateMazeJoystick(event) {
  const rect = mazeJoystick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const limit = rect.width * 0.32;
  const deltaX = event.clientX - centerX;
  const deltaY = event.clientY - centerY;
  const distance = Math.hypot(deltaX, deltaY);
  const scale = distance > limit ? limit / distance : 1;
  const x = deltaX * scale;
  const y = deltaY * scale;
  mazeInput.x = x / limit;
  mazeInput.y = y / limit;
  mazeJoystickKnob.style.left = `calc(50% + ${x}px)`;
  mazeJoystickKnob.style.top = `calc(50% + ${y}px)`;
}

mazeJoystick.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  mazeJoystickPointer = event.pointerId;
  mazeJoystick.setPointerCapture(event.pointerId);
  updateMazeJoystick(event);
});
mazeJoystick.addEventListener("pointermove", (event) => {
  if (event.pointerId === mazeJoystickPointer) updateMazeJoystick(event);
});
for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
  mazeJoystick.addEventListener(eventName, () => {
    mazeJoystickPointer = null;
    mazeInput.x = 0;
    mazeInput.y = 0;
    resetMazeJoystick();
  });
}

mazeCanvas.addEventListener("pointerdown", (event) => {
  mazeLookPointer = event.pointerId;
  mazeLookStart = { x: event.clientX, y: event.clientY };
  mazeLookLast = { x: event.clientX, y: event.clientY };
  mazeCanvas.setPointerCapture(event.pointerId);
});
mazeCanvas.addEventListener("pointermove", (event) => {
  if (event.pointerId !== mazeLookPointer || !mazeLookLast) return;
  const deltaX = event.clientX - mazeLookLast.x;
  const deltaY = event.clientY - mazeLookLast.y;
  mazePlayer.angle += deltaX * 0.006;
  mazePlayer.pitch = Math.max(-0.09, Math.min(0.09, mazePlayer.pitch - deltaY / mazeCanvas.clientHeight * 0.18));
  mazeLookLast = { x: event.clientX, y: event.clientY };
});
mazeCanvas.addEventListener("pointerup", (event) => {
  if (mazeLookPointer !== event.pointerId) return;
  if (mazeLookStart && Math.hypot(event.clientX - mazeLookStart.x, event.clientY - mazeLookStart.y) < 10) {
    tapMazeDoor(event.clientX, event.clientY);
  }
  mazeLookPointer = null;
  mazeLookStart = null;
  mazeLookLast = null;
});
for (const eventName of ["pointercancel", "lostpointercapture"]) {
  mazeCanvas.addEventListener(eventName, (event) => {
    if (mazeLookPointer !== event.pointerId) return;
    mazeLookPointer = null;
    mazeLookStart = null;
    mazeLookLast = null;
  });
}

window.addEventListener("keydown", (event) => {
  if (!mazeRunning) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "spacebar") {
    event.preventDefault();
    attackMazeMonster();
  } else if (key === "f" && mazeInventory.flashlight) {
    mazeInventory.flashlightOn = !mazeInventory.flashlightOn;
    saveMazeInventory();
    setMazeMessage(`Flashlight ${mazeInventory.flashlightOn ? "on" : "off"}`);
    renderMazeShop();
  } else if (key === "1" && mazeInventory.knife) {
    mazeInventory.weapon = "knife";
    saveMazeInventory();
    setMazeMessage("Knife equipped");
    renderMazeShop();
  } else if (key === "2" && mazeInventory.gun) {
    mazeInventory.weapon = "gun";
    saveMazeInventory();
    setMazeMessage("Gun equipped");
    renderMazeShop();
  } else if ((key === "h" || key === "3") && mazeInventory.medkits > 0) {
    useMazeMedkit();
  } else if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
    mazeKeys.add(key);
  }
});
window.addEventListener("keyup", (event) => mazeKeys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => {
  mazeKeys.clear();
  mazeInput.x = 0;
  mazeInput.y = 0;
  resetMazeJoystick();
});

document.getElementById("mazeShopButton").addEventListener("click", openMazeShop);
document.getElementById("mazeShopClose").addEventListener("click", closeMazeShop);
document.getElementById("mazeLightsOutButton").addEventListener("click", () => {
  if (!mazeLightsOutActive || !mazeInventory.flashlightOn) return;
  mazeInventory.flashlightOn = false;
  saveMazeInventory();
  renderMazeShop();
  setMazeMessage("Flashlight off · Stay in the dark");
});
mazeShopItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-maze-item]");
  if (button && !button.disabled) purchaseMazeItem(button.dataset.mazeItem);
});
mazeAttackButton.addEventListener("click", attackMazeMonster);
document.getElementById("mazeRestartButton").addEventListener("click", startMaze);
document.getElementById("mazeCard").addEventListener("click", startMaze);
document.getElementById("mazeHomeButton").addEventListener("click", () => {
  stopMaze();
  mazeScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
});
window.addEventListener("resize", () => {
  if (!mazeScreen.classList.contains("hidden")) resizeMaze();
});
