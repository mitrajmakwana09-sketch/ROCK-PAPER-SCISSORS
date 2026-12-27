
"use strict";

/* =========================================
   RPS ARENA - FRIEND GAME
========================================= */

let player1Score = 0;
let player2Score = 0;

let currentPlayer = 1;
let player1Choice = null;
let player2Choice = null;
let isPlaying = false;

let matchHistory = [];

const choices = {
    rock: "✊",
    paper: "✋",
    scissors: "✌️"
};


/* =========================================
   DOM ELEMENTS
========================================= */

const player1NameInput = document.getElementById("player1Name");
const player2NameInput = document.getElementById("player2Name");

const player1ScoreElement = document.getElementById("player1Score");
const player2ScoreElement = document.getElementById("player2Score");

const player1ChoiceElement = document.getElementById("player1Choice");
const player2ChoiceElement = document.getElementById("player2Choice");

const resultTitleElement = document.getElementById("resultTitle");
const resultMessageElement = document.getElementById("resultMessage");

const turnMessageElement = document.getElementById("turnMessage");

const choiceButtons = document.querySelectorAll(".choice-btn");

const historyContainer = document.getElementById("matchHistory");


/* =========================================
   INITIALIZE GAME
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    if (!player1ScoreElement || !player2ScoreElement) {
        console.error("Friend game HTML elements are missing.");
        return;
    }

    choiceButtons.forEach(button => {

        button.addEventListener("click", () => {

            const choice = button.dataset.choice;

            if (choice) {
                selectChoice(choice);
            }

        });

    });

    updateScore();

    updateTurn();

    renderHistory();

});


/* =========================================
   PLAYER NAMES
========================================= */

function getPlayerName(player) {

    const input = player === 1
        ? player1NameInput
        : player2NameInput;

    const defaultName = player === 1
        ? "Player 1"
        : "Player 2";

    return input && input.value.trim()
        ? input.value.trim().slice(0, 20)
        : defaultName;

}


/* =========================================
   SELECT PLAYER CHOICE
========================================= */

function selectChoice(choice) {

    if (isPlaying) return;

    if (!Object.prototype.hasOwnProperty.call(choices, choice)) {
        showMessage("INVALID MOVE", "Choose a valid option.");
        return;
    }

    if (currentPlayer === 1) {

        player1Choice = choice;

        player1ChoiceElement.textContent = choices[choice];

        currentPlayer = 2;

        updateTurn();

        showMessage(
            "PLAYER 1 SELECTED",
            "Now pass the device to Player 2."
        );

    } else {

        player2Choice = choice;

        player2ChoiceElement.textContent = choices[choice];

        finishRound();

    }

}


/* =========================================
   FINISH ROUND
========================================= */

async function finishRound() {

    if (!player1Choice || !player2Choice || isPlaying) {
        return;
    }

    isPlaying = true;

    disableButtons(true);

    showMessage(
        "CALCULATING RESULT...",
        "Checking the winner."
    );

    try {

        const response = await fetch("/api/game/friend", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                player1_choice: player1Choice,
                player2_choice: player2Choice
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to calculate result.");
        }

        displayResult(data);

    } catch (error) {

        console.error("Friend game error:", error);

        // Fallback to local calculation if the API is unavailable.
        displayLocalResult();

        showMessage(
            "LOCAL GAME RESULT",
            "Backend unavailable. Result calculated in browser."
        );

    } finally {

        isPlaying = false;

        disableButtons(false);

    }

}


/* =========================================
   DISPLAY RESULT
========================================= */

function displayResult(data) {

    const result = data.result;

    const player1Name = getPlayerName(1);
    const player2Name = getPlayerName(2);

    if (result === "win") {

        player1Score++;

        showMessage(
            "🏆 " + player1Name + " WINS!",
            "Congratulations! Great move."
        );

    } else if (result === "loss") {

        player2Score++;

        showMessage(
            "🏆 " + player2Name + " WINS!",
            "Congratulations! Great move."
        );

    } else {

        showMessage(
            "🤝 IT'S A DRAW!",
            "Both players selected the same move."
        );

    }

    updateScore();

    addHistory(result);

    animateChoices();

}


/* =========================================
   LOCAL FALLBACK RESULT
========================================= */

function displayLocalResult() {

    let result;

    if (player1Choice === player2Choice) {

        result = "draw";

    } else if (

        (player1Choice === "rock" && player2Choice === "scissors") ||
        (player1Choice === "paper" && player2Choice === "rock") ||
        (player1Choice === "scissors" && player2Choice === "paper")

    ) {

        result = "win";

    } else {

        result = "loss";

    }

    displayResult({
        result: result
    });

}


/* =========================================
   UPDATE SCORE
========================================= */

function updateScore() {

    player1ScoreElement.textContent = player1Score;

    player2ScoreElement.textContent = player2Score;

}


/* =========================================
   UPDATE TURN
========================================= */

function updateTurn() {

    if (turnMessageElement) {

        turnMessageElement.textContent =
            currentPlayer === 1
                ? "Player 1: Choose your move"
                : "Player 2: Choose your move";

    }

}


/* =========================================
   SHOW RESULT MESSAGE
========================================= */

function showMessage(title, message) {

    resultTitleElement.textContent = title;

    resultMessageElement.textContent = message;

}


/* =========================================
   MATCH HISTORY
========================================= */

function addHistory(result) {

    const player1Name = getPlayerName(1);
    const player2Name = getPlayerName(2);

    let winner;

    if (result === "win") {
        winner = player1Name;
    } else if (result === "loss") {
        winner = player2Name;
    } else {
        winner = "Draw";
    }

    matchHistory.unshift({
        player1: player1Name,
        player2: player2Name,
        player1Choice: player1Choice,
        player2Choice: player2Choice,
        winner: winner,
        time: new Date().toLocaleTimeString()
    });

    // Keep the latest 10 matches
    matchHistory = matchHistory.slice(0, 10);

    renderHistory();

}


function renderHistory() {

    if (!historyContainer) return;

    if (matchHistory.length === 0) {

        historyContainer.innerHTML =
            '<p class="history-empty">No matches played yet.</p>';

        return;

    }

    historyContainer.replaceChildren();

    matchHistory.forEach((match, index) => {

        const item = document.createElement("div");
        item.className = "history-item";

        const heading = document.createElement("strong");
        heading.textContent = `Round ${matchHistory.length - index}`;

        const details = document.createElement("p");
        details.textContent =
            `${match.player1} (${match.player1Choice}) vs ` +
            `${match.player2} (${match.player2Choice})`;

        const winner = document.createElement("span");
        winner.textContent = `Winner: ${match.winner} • ${match.time}`;

        item.append(heading, details, winner);

        historyContainer.appendChild(item);

    });

}


/* =========================================
   NEXT ROUND
========================================= */

function nextRound() {

    if (isPlaying) return;

    player1Choice = null;
    player2Choice = null;

    player1ChoiceElement.textContent = "❔";
    player2ChoiceElement.textContent = "❔";

    currentPlayer = 1;

    updateTurn();

    showMessage(
        "READY FOR NEXT ROUND?",
        "Player 1, select your move first."
    );

}


/* =========================================
   RESET GAME
========================================= */

function resetGame() {

    if (isPlaying) return;

    player1Score = 0;
    player2Score = 0;

    player1Choice = null;
    player2Choice = null;

    currentPlayer = 1;

    matchHistory = [];

    player1ChoiceElement.textContent = "❔";
    player2ChoiceElement.textContent = "❔";

    updateScore();

    updateTurn();

    renderHistory();

    showMessage(
        "GAME RESET",
        "Start a fresh match!"
    );

}


/* =========================================
   DISABLE BUTTONS
========================================= */

function disableButtons(disabled) {

    choiceButtons.forEach(button => {
        button.disabled = disabled;
    });

}


/* =========================================
   ANIMATIONS
========================================= */

function animateChoices() {

    [
        player1ChoiceElement,
        player2ChoiceElement
    ].forEach(element => {

        element.classList.remove("animate");

        void element.offsetWidth;

        element.classList.add("animate");

    });

}


/* =========================================
   KEYBOARD SHORTCUTS
========================================= */

document.addEventListener("keydown", event => {

    if (isPlaying) return;

    const keyboardChoices = {
        r: "rock",
        p: "paper",
        s: "scissors"
    };

    const choice = keyboardChoices[event.key.toLowerCase()];

    if (choice) {
        selectChoice(choice);
    }

});
