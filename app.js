"use strict";

const gameTime = document.querySelector("#game-time");
const shiftLength = document.querySelector("#shift-length");
const oppositionName = document.querySelector("#opposition-name");
const teamSide = document.querySelector("#team-side");
const timer = document.querySelector("#timer");
const homeTeam = document.querySelector("#home-team");
const awayTeam = document.querySelector("#away-team");
const homeScore = document.querySelector("#home-score");
const awayScore = document.querySelector("#away-score");
const score = document.querySelector("#score");
const scoreOpposition = document.querySelector("#score-opposition");
const currentField = document.querySelector("#current-field");
const currentFieldPlayers = document.querySelector("#current-field-players");
const startGame = document.querySelector("#start-game");
const pauseGame = document.querySelector("#pause-game");
const timerStatus = document.querySelector("#timer-status");
const goalie = document.querySelector("#goalie");
const players = document.querySelector("#players");
const fieldCount = document.querySelector("#field-count");
const shuffle = document.querySelector("#shuffle");
const chooseLineup = document.querySelector("#choose-lineup");
const manualLineup = document.querySelector("#manual-lineup");
const manualPlayers = document.querySelector("#manual-players");
const useLineup = document.querySelector("#use-lineup");
const lineupStatus = document.querySelector("#lineup-status");
const lineup = document.querySelector("#lineup");
const playingTime = document.querySelector("#playing-time");
const playingTimeRows = document.querySelector("#playing-time-rows");
const substitution = document.querySelector("#substitution");
const substitutionStatus = document.querySelector("#substitution-status");
const nextSubstitutionRows = document.querySelector("#next-substitution-rows");
const noSubstitutes = document.querySelector("#no-substitutes");
const swapPlayers = document.querySelector("#swap-players");
const tabs = [...document.querySelectorAll('[role="tab"]')];

function selectTab(tab) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", event => {
    const index = tabs.indexOf(tab);
    let next;
    if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
    else if (event.key === "ArrowLeft") next = tabs[(index + tabs.length - 1) % tabs.length];
    else if (event.key === "Home") next = tabs[0];
    else if (event.key === "End") next = tabs[tabs.length - 1];
    else return;
    event.preventDefault();
    selectTab(next);
    next.focus();
  });
}

let roster = [];
let currentPlayers = [];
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
let substitutionDue = false;
let teamGoals = 0;
let oppositionGoals = 0;

function renderScore() {
  const isHome = teamSide.value === "home";
  const opponent = oppositionName.value.trim() || "Opposition";
  homeTeam.textContent = `${isHome ? "Your team" : opponent} (Home)`;
  awayTeam.textContent = `${isHome ? opponent : "Your team"} (Away)`;
  homeScore.textContent = isHome ? teamGoals : oppositionGoals;
  awayScore.textContent = isHome ? oppositionGoals : teamGoals;
}

oppositionName.addEventListener("input", renderScore);
teamSide.addEventListener("change", renderScore);
score.addEventListener("click", () => {
  teamGoals++;
  renderScore();
});
scoreOpposition.addEventListener("click", () => {
  oppositionGoals++;
  renderScore();
});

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

function renderPlayerList(list, names) {
  list.replaceChildren(...names.map(name => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
}

function renderCurrentLineup() {
  const goalieName = goalie.value.trim();
  renderPlayerList(currentFieldPlayers, goalieName
    ? [`Goalie: ${goalieName}`, ...currentPlayers]
    : currentPlayers);
  currentField.hidden = currentPlayers.length === 0;
}

function getNextUpPlayers() {
  const active = new Set(currentPlayers);
  return roster
    .map((name, index) => ({ name, index, time: fieldTimes.get(name) || 0 }))
    .filter(player => !active.has(player.name))
    .sort((a, b) => a.time - b.time || a.index - b.index)
    .map(player => player.name);
}

function getNextSubstitution() {
  const incoming = getNextUpPlayers().slice(0, currentPlayers.length);
  const outgoing = [...currentPlayers]
    .map((name, index) => ({ name, index, time: fieldTimes.get(name) || 0 }))
    .sort((a, b) => b.time - a.time || a.index - b.index)
    .slice(0, incoming.length)
    .map(player => player.name);
  return { incoming, outgoing };
}

function renderNextUp() {
  const { incoming, outgoing } = getNextSubstitution();
  noSubstitutes.hidden = incoming.length > 0;
  nextSubstitutionRows.replaceChildren(...incoming.map((name, index) => {
    const row = document.createElement("tr");
    const outgoingCell = document.createElement("td");
    const incomingCell = document.createElement("td");
    outgoingCell.textContent = outgoing[index];
    incomingCell.textContent = name;
    row.append(outgoingCell, incomingCell);
    return row;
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

function showSubstitutionDue() {
  const hasSubstitutes = getNextUpPlayers().length > 0;
  substitutionStatus.textContent = hasSubstitutes
    ? "Substitution time. Swap players when ready."
    : "Substitution time, but no substitutes are available.";
  substitution.hidden = false;
  swapPlayers.disabled = !hasSubstitutes;
  swapPlayers.classList.add("swap-due");
}

function updateGame() {
  const elapsed = Math.min(getElapsedTime(), gameDurationMs);
  const timePlayed = Math.max(0, elapsed - lastAccountedElapsed);
  for (const name of currentPlayers) {
    fieldTimes.set(name, (fieldTimes.get(name) || 0) + timePlayed);
  }
  lastAccountedElapsed = elapsed;
  showTime(Math.max(0, Math.ceil((gameDurationMs - elapsed) / 1000)));

  if (elapsed >= nextSubstitutionAt && elapsed < gameDurationMs && !substitutionDue) {
    substitutionDue = true;
    showSubstitutionDue();
  }

  if (elapsed >= gameDurationMs) {
    clearInterval(gameInterval);
    clearInterval(playingTimeInterval);
    gameInterval = null;
    playingTimeInterval = null;
    gameRunning = false;
    gameTime.disabled = false;
    shiftLength.disabled = false;
    setLineupInputsDisabled(false);
    startGame.disabled = false;
    pauseGame.disabled = true;
    pauseGame.textContent = "Pause game";
    timerStatus.textContent = "Game finished.";
    substitutionDue = false;
    substitution.hidden = true;
    swapPlayers.disabled = true;
    swapPlayers.classList.remove("swap-due");
    renderPlayingTime();
    renderNextUp();
  }
}

function setLineupInputsDisabled(disabled) {
  for (const input of [goalie, players, fieldCount, shuffle, chooseLineup, manualLineup]) input.disabled = disabled;
}

gameTime.addEventListener("input", () => {
  if (gameTime.checkValidity()) {
    showTime(Number(gameTime.value) * 60);
    timerStatus.textContent = "";
  }
});

startGame.addEventListener("click", () => {
  if (!gameTime.checkValidity() || !shiftLength.checkValidity()) {
    selectTab(tabs[0]);
  }
  if (!gameTime.reportValidity() || !shiftLength.reportValidity()) return;

  if (lineup.hidden) {
    timerStatus.textContent = "Choose or shuffle a starting lineup before starting the game.";
    return;
  }

  roster = getRosterNames();
  if (roster.length < Number(fieldCount.value)) {
    timerStatus.textContent = `Add at least ${fieldCount.value} field players before starting the game.`;
    return;
  }

  teamGoals = 0;
  oppositionGoals = 0;
  renderScore();
  gameDurationMs = Number(gameTime.value) * 60 * 1000;
  shiftDurationMs = Number(shiftLength.value) * 60 * 1000;
  currentPlayers = currentPlayers.filter(name => roster.includes(name));
  fieldTimes = new Map(roster.map(name => [name, 0]));
  elapsedBeforeRun = 0;
  lastAccountedElapsed = 0;
  nextSubstitutionAt = shiftDurationMs;
  substitutionDue = false;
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
  swapPlayers.disabled = true;
  swapPlayers.classList.remove("swap-due");
  playingTime.hidden = false;
  renderPlayingTime();
  renderNextUp();
  gameInterval = setInterval(updateGame, 250);
  playingTimeInterval = setInterval(() => {
    renderPlayingTime();
    renderNextUp();
  }, 5000);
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
    renderNextUp();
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

swapPlayers.addEventListener("click", () => {
  if (!substitutionDue) return;
  updateGame();
  if (!substitutionDue) return;

  const { incoming, outgoing } = getNextSubstitution();
  const leaving = new Set(outgoing);
  currentPlayers = currentPlayers.filter(name => !leaving.has(name)).concat(incoming);

  renderCurrentLineup();
  renderPlayingTime();
  renderNextUp();
  substitution.hidden = true;
  substitutionDue = false;
  swapPlayers.disabled = true;
  swapPlayers.classList.remove("swap-due");
  timerStatus.textContent = "Players swapped.";
  nextSubstitutionAt = getElapsedTime() + shiftDurationMs;
});

for (const input of [goalie, players, fieldCount]) {
  input.addEventListener("input", () => {
    lineup.hidden = true;
    currentField.hidden = true;
    manualLineup.hidden = true;
    lineupStatus.textContent = "";
  });
}

function setStartingLineup(names, selected, status) {
  roster = names;
  fieldTimes = new Map();
  currentPlayers = selected;
  renderCurrentLineup();
  renderNextUp();
  lineupStatus.textContent = status;
  timerStatus.textContent = "";
  manualLineup.hidden = true;
  lineup.hidden = false;
  selectTab(tabs[1]);
  tabs[1].focus();
}

chooseLineup.addEventListener("click", () => {
  if (!fieldCount.reportValidity()) return;

  const names = getRosterNames();
  const count = Number(fieldCount.value);
  lineup.hidden = true;
  currentField.hidden = true;
  manualLineup.hidden = true;
  if (names.length < count) {
    lineupStatus.textContent = `Add at least ${count} field players to choose the lineup.`;
    return;
  }

  manualPlayers.replaceChildren(...names.map(name => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = name;
    label.append(input, document.createTextNode(name));
    return label;
  }));
  lineupStatus.textContent = `Select ${count} field players.`;
  manualLineup.hidden = false;
});

useLineup.addEventListener("click", () => {
  const selected = [...manualPlayers.querySelectorAll("input:checked")].map(input => input.value);
  const count = Number(fieldCount.value);
  if (selected.length !== count) {
    lineupStatus.textContent = `Select exactly ${count} field players.`;
    return;
  }
  setStartingLineup(getRosterNames(), selected, "Starting lineup selected.");
});

shuffle.addEventListener("click", () => {
  if (!fieldCount.reportValidity()) return;

  const names = getRosterNames();
  const count = Number(fieldCount.value);
  if (names.length < count) {
    lineup.hidden = true;
    currentField.hidden = true;
    manualLineup.hidden = true;
    lineupStatus.textContent = `Add at least ${count} field players to shuffle the lineup.`;
    return;
  }

  const shuffledNames = [...names];
  for (let i = shuffledNames.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledNames[i], shuffledNames[j]] = [shuffledNames[j], shuffledNames[i]];
  }

  setStartingLineup(names, shuffledNames.slice(0, count), "Starting lineup shuffled.");
});
