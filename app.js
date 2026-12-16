"use strict";

const gameTime = document.querySelector("#game-time");
const shiftLength = document.querySelector("#shift-length");
const timer = document.querySelector("#timer");
const startGame = document.querySelector("#start-game");
const pauseGame = document.querySelector("#pause-game");
const timerStatus = document.querySelector("#timer-status");
const goalie = document.querySelector("#goalie");
const players = document.querySelector("#players");
const fieldCount = document.querySelector("#field-count");
const shuffle = document.querySelector("#shuffle");
const lineupStatus = document.querySelector("#lineup-status");
const lineup = document.querySelector("#lineup");
const startingGoalie = document.querySelector("#starting-goalie");
const startingPlayers = document.querySelector("#starting-players");
const playingTime = document.querySelector("#playing-time");
const playingTimeRows = document.querySelector("#playing-time-rows");
const substitution = document.querySelector("#substitution");
const substitutionStatus = document.querySelector("#substitution-status");
const suggestedPlayers = document.querySelector("#suggested-players");
const applySubstitution = document.querySelector("#apply-substitution");

let roster = [];
let currentPlayers = [];
let suggestedLineup = [];
let fieldTimes = new Map();
let gameDurationMs = 0;
let shiftDurationMs = 0;
let elapsedBeforeRun = 0;
let runStartedAt = 0;
let lastAccountedElapsed = 0;
let nextSubstitutionAt = 0;
let gameInterval = null;
let playingTimeInterval = null;
let gameRunning = false;

function showTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  timer.textContent = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getElapsedTime() {
  return elapsedBeforeRun + (gameRunning ? Date.now() - runStartedAt : 0);
}

function getRosterNames() {
  const seen = new Set();
  return players.value.split(/\r?\n/).map(name => name.trim()).filter(name => {
    const key = name.toLocaleLowerCase();
    if (!name || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function renderCurrentLineup() {
  startingPlayers.replaceChildren(...currentPlayers.map(name => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
}

function renderPlayingTime() {
  playingTimeRows.replaceChildren(...roster.map(name => {
    const row = document.createElement("tr");
    const playerCell = document.createElement("th");
    const timeCell = document.createElement("td");
    playerCell.scope = "row";
    playerCell.textContent = name;
    timeCell.textContent = formatDuration(fieldTimes.get(name) || 0);
    row.append(playerCell, timeCell);
    return row;
  }));
}

function suggestSubstitution() {
  const active = new Set(currentPlayers);
  suggestedLineup = roster
    .map((name, index) => ({ name, index, time: fieldTimes.get(name) || 0 }))
    .sort((a, b) => a.time - b.time
      || Number(active.has(a.name)) - Number(active.has(b.name))
      || a.index - b.index)
    .slice(0, Number(fieldCount.value))
    .map(player => player.name);

  suggestedPlayers.replaceChildren(...suggestedLineup.map(name => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
  substitutionStatus.textContent = "Substitution time. The suggested lineup prioritizes players with the least field time.";
  substitution.hidden = false;
}

function updateGame() {
  const elapsed = Math.min(getElapsedTime(), gameDurationMs);
  const timePlayed = Math.max(0, elapsed - lastAccountedElapsed);
  for (const name of currentPlayers) {
    fieldTimes.set(name, (fieldTimes.get(name) || 0) + timePlayed);
  }
  lastAccountedElapsed = elapsed;
  showTime(Math.max(0, Math.ceil((gameDurationMs - elapsed) / 1000)));

  if (elapsed >= nextSubstitutionAt && elapsed < gameDurationMs && substitution.hidden) {
    suggestSubstitution();
    nextSubstitutionAt = elapsed + shiftDurationMs;
  }

  if (elapsed >= gameDurationMs) {
    clearInterval(gameInterval);
    clearInterval(playingTimeInterval);
    gameInterval = null;
    playingTimeInterval = null;
    gameRunning = false;
    gameTime.disabled = false;
    shiftLength.disabled = false;
    for (const input of [goalie, players, fieldCount, shuffle]) input.disabled = false;
    startGame.disabled = false;
    pauseGame.disabled = true;
    pauseGame.textContent = "Pause game";
    timerStatus.textContent = "Game finished.";
    suggestedLineup = [];
    substitution.hidden = true;
    renderPlayingTime();
  }
}

function setLineupInputsDisabled(disabled) {
  for (const input of [goalie, players, fieldCount, shuffle]) input.disabled = disabled;
}

gameTime.addEventListener("input", () => {
  if (gameTime.checkValidity()) {
    showTime(Number(gameTime.value) * 60);
    timerStatus.textContent = "";
  }
});

startGame.addEventListener("click", () => {
  if (!gameTime.reportValidity() || !shiftLength.reportValidity()) return;

  if (lineup.hidden) {
    timerStatus.textContent = "Shuffle a starting lineup before starting the game.";
    return;
  }

  roster = getRosterNames();
  if (roster.length < Number(fieldCount.value)) {
    timerStatus.textContent = `Add at least ${fieldCount.value} field players before starting the game.`;
    return;
  }

  gameDurationMs = Number(gameTime.value) * 60 * 1000;
  shiftDurationMs = Number(shiftLength.value) * 60 * 1000;
  currentPlayers = currentPlayers.filter(name => roster.includes(name));
  fieldTimes = new Map(roster.map(name => [name, 0]));
  elapsedBeforeRun = 0;
  lastAccountedElapsed = 0;
  nextSubstitutionAt = shiftDurationMs;
  runStartedAt = Date.now();
  gameRunning = true;
  gameTime.disabled = true;
  shiftLength.disabled = true;
  setLineupInputsDisabled(true);
  startGame.disabled = true;
  pauseGame.disabled = false;
  pauseGame.textContent = "Pause game";
  timerStatus.textContent = "Game in progress.";
  substitution.hidden = true;
  playingTime.hidden = false;
  renderPlayingTime();
  gameInterval = setInterval(updateGame, 250);
  playingTimeInterval = setInterval(renderPlayingTime, 30000);
});

pauseGame.addEventListener("click", () => {
  if (gameRunning) {
    updateGame();
    if (!gameRunning) return;
    elapsedBeforeRun = getElapsedTime();
    gameRunning = false;
    clearInterval(gameInterval);
    gameInterval = null;
    pauseGame.textContent = "Resume game";
    timerStatus.textContent = "Game paused.";
    renderPlayingTime();
    return;
  }

  if (elapsedBeforeRun < gameDurationMs) {
    runStartedAt = Date.now();
    gameRunning = true;
    pauseGame.textContent = "Pause game";
    timerStatus.textContent = "Game in progress.";
    gameInterval = setInterval(updateGame, 250);
  }
});

applySubstitution.addEventListener("click", () => {
  if (!suggestedLineup.length) return;
  updateGame();
  if (!suggestedLineup.length) return;
  currentPlayers = suggestedLineup;
  suggestedLineup = [];
  renderCurrentLineup();
  renderPlayingTime();
  substitution.hidden = true;
  timerStatus.textContent = "Suggested lineup applied.";
  nextSubstitutionAt = getElapsedTime() + shiftDurationMs;
});

for (const input of [goalie, players, fieldCount]) {
  input.addEventListener("input", () => {
    lineup.hidden = true;
    lineupStatus.textContent = "";
  });
}

shuffle.addEventListener("click", () => {
  if (!fieldCount.reportValidity()) return;

  const names = getRosterNames();
  const count = Number(fieldCount.value);
  if (names.length < count) {
    lineup.hidden = true;
    lineupStatus.textContent = `Add at least ${count} field players to shuffle the lineup.`;
    return;
  }

  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }

  startingGoalie.textContent = goalie.value.trim() ? `Goalie: ${goalie.value.trim()}` : "No goalie entered.";
  currentPlayers = names.slice(0, count);
  renderCurrentLineup();
  lineupStatus.textContent = "Starting lineup shuffled.";
  lineup.hidden = false;
});
