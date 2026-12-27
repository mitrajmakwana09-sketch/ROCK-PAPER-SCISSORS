
"use strict";

/* =========================================
   RPS ARENA - COMPUTER GAME
========================================= */

// Game state
let playerScore = 0;
let computerScore = 0;
let isPlaying = false;

// Game choices
const choices = {
    rock: "✊",
    paper: "✋",
    scissors: "✌️"
};

// DOM elements
const playerScoreElement = document.getElementById("playerScore");
const computerScoreElement = document.getElementById("computerScore");

const playerChoiceElement = document.getElementById("playerChoice");
const computerChoiceElement = document.getElementById("computerChoice");

const resultTitleElement = document.getElementById("resultTitle");
const resultMessageElement = document.getElementById("resultMessage");

const choiceButtons = document.querySelectorAll(".choice-btn");

const nextRoundButton = document.querySelector(".play-again");
const resetButton = document.querySelector(".reset");


/* =========================================
   INITIALIZE GAME
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    if (!playerScoreElement || !computerScoreElement) {
        console.error("Game HTML elements are missing.");
        return;
    }

    choiceButtons.forEach(button => {
        button.addEventListener("click", () => {

            const choice = button.dataset.choice;

            if (choice) {
                playGame(choice);
            }

        });
    });

    if (nextRoundButton) {
        nextRoundButton.addEventListener("click", playAgain);
    }

    if (resetButton) {
        resetButton.addEventListener("click", resetGame);
    }

    updateScore();

});


/* =========================================
   PLAY GAME
========================================= */

async function playGame(playerChoice) {

    if (isPlaying) return;

    if (!Object.prototype.hasOwnProperty.call(choices, playerChoice)) {
        showMessage("INVALID MOVE", "Please select Rock, Paper or Scissors.");
        return;
    }

    isPlaying = true;
    disableButtons(true);

    playerChoiceElement.textContent = choices[playerChoice];
    computerChoiceElement.textContent = "⏳";

    resultTitleElement.textContent = "BATTLE IN PROGRESS...";
    resultMessageElement.textContent = "Computer is choosing its move.";

    try {

        const response = await fetch("/api/game/computer", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                choice: playerChoice
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Game request failed.");
        }

        showGameResult(data);

    } catch (error) {

        console.error("Computer game error:", error);

        computerChoiceElement.textContent = "❔";

        showMessage(
            "GAME ERROR",
            error.message || "Unable to connect to the server."
        );

    } finally {

        isPlaying = false;
        disableButtons(false);

    }
}


/* =========================================
   DISPLAY GAME RESULT
========================================= */

function showGameResult(data) {

    const playerChoice = data.player_choice;
    const computerChoice = data.computer_choice;
    const result = data.result;

    playerChoiceElement.textContent = choices[playerChoice] || "❔";

    computerChoiceElement.textContent = choices[computerChoice] || "❔";

    if (result === "win") {

        playerScore++;

        showMessage(
            "🎉 YOU WIN!",
            "Excellent move! You defeated the computer."
        );

    } else if (result === "loss") {

        computerScore++;

        showMessage(
            "🤖 COMPUTER WINS!",
            "Good try! Try another round."
        );

    } else if (result === "draw") {

        showMessage(
            "🤝 IT'S A DRAW!",
            "Both selected the same move."
        );

    } else {

        showMessage(
            "UNKNOWN RESULT",
            "Please try again."
        );

    }

    updateScore();

    animateChoices();
}


/* =========================================
   UPDATE SCORE
========================================= */

function updateScore() {

    playerScoreElement.textContent = playerScore;

    computerScoreElement.textContent = computerScore;

}


/* =========================================
   RESULT MESSAGE
========================================= */

function showMessage(title, message) {

    resultTitleElement.textContent = title;

    resultMessageElement.textContent = message;

}


/* =========================================
   NEXT ROUND
========================================= */

function playAgain() {

    if (isPlaying) return;

    playerChoiceElement.textContent = "❔";

    computerChoiceElement.textContent = "❔";

    showMessage(
        "READY?",
        "Choose your next move!"
    );

    choiceButtons.forEach(button => {
        button.disabled = false;
    });

}


/* =========================================
   RESET GAME
========================================= */

function resetGame() {

    if (isPlaying) return;

    playerScore = 0;

    computerScore = 0;

    updateScore();

    playAgain();

    showMessage(
        "GAME RESET",
        "Your score has been reset. Start a new game!"
    );

}


/* =========================================
   DISABLE / ENABLE BUTTONS
========================================= */

function disableButtons(disabled) {

    choiceButtons.forEach(button => {
        button.disabled = disabled;
    });

}


/* =========================================
   ANIMATION
========================================= */

function animateChoices() {

    const elements = [
        playerChoiceElement,
        computerChoiceElement
    ];

    elements.forEach(element => {

        element.classList.remove("animate");

        void element.offsetWidth;

        element.classList.add("animate");

    });

}


/* =========================================
   KEYBOARD CONTROLS
========================================= */

document.addEventListener("keydown", event => {

    if (isPlaying) return;

    const key = event.key.toLowerCase();

    const keyboardChoices = {
        r: "rock",
        p: "paper",
        s: "scissors"
    };

    if (keyboardChoices[key]) {
        playGame(keyboardChoices[key]);
    }

});
