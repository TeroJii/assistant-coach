"use strict";

const gameTime = document.querySelector("#game-time");
const timer = document.querySelector("#timer");
const startGame = document.querySelector("#start-game");
const timerStatus = document.querySelector("#timer-status");
const goalie = document.querySelector("#goalie");
const players = document.querySelector("#players");
const fieldCount = document.querySelector("#field-count");
const shuffle = document.querySelector("#shuffle");
const lineupStatus = document.querySelector("#lineup-status");
const lineup = document.querySelector("#lineup");
const startingGoalie = document.querySelector("#starting-goalie");
const startingPlayers = document.querySelector("#starting-players");

function showTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  timer.textContent = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

gameTime.addEventListener("input", () => {
  if (gameTime.checkValidity()) {
    showTime(Number(gameTime.value) * 60);
    timerStatus.textContent = "";
  }
});

startGame.addEventListener("click", () => {
  if (!gameTime.reportValidity()) return;

  const endTime = Date.now() + Number(gameTime.value) * 60 * 1000;
  showTime(Number(gameTime.value) * 60);
  gameTime.disabled = true;
  startGame.disabled = true;
  timerStatus.textContent = "Game in progress.";

  const interval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    showTime(remaining);
    if (remaining === 0) {
      clearInterval(interval);
      gameTime.disabled = false;
      startGame.disabled = false;
      timerStatus.textContent = "Game finished.";
    }
  }, 250);
});

for (const input of [goalie, players, fieldCount]) {
  input.addEventListener("input", () => {
    lineup.hidden = true;
    lineupStatus.textContent = "";
  });
}

shuffle.addEventListener("click", () => {
  if (!fieldCount.reportValidity()) return;

  const names = players.value.split(/\r?\n/).map(name => name.trim()).filter(Boolean);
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
  startingPlayers.replaceChildren(...names.slice(0, count).map(name => {
    const item = document.createElement("li");
    item.textContent = name;
    return item;
  }));
  lineupStatus.textContent = "Starting lineup shuffled.";
  lineup.hidden = false;
});
