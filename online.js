
"use strict";

/* =========================================
   RPS ARENA - ONLINE MULTIPLAYER
========================================= */

let socket = null;
let currentRoom = null;
let playerName = "Player";
let hasMoved = false;

const choices = {
    rock: "✊",
    paper: "✋",
    scissors: "✌️"
};

document.addEventListener("DOMContentLoaded", () => {
    initializeOnlineGame();
});

function initializeOnlineGame() {

    if (typeof io === "undefined") {
        showStatus("Socket.IO library not loaded.", "error");
        return;
    }

    socket = io();

    playerName =
        document.getElementById("playerName")?.value.trim() ||
        "Player";

    registerSocketEvents();
    registerButtonEvents();

}


/* =========================================
   SOCKET CONNECTION
========================================= */

function registerSocketEvents() {

    socket.on("connect", () => {
        showStatus("Connected to RPS Arena!", "success");
    });

    socket.on("disconnect", () => {
        showStatus("Disconnected from server.", "error");
    });

    socket.on("connect_error", error => {
        console.error("Connection error:", error);
        showStatus("Unable to connect. Try again.", "error");
    });

    socket.on("room_created", data => {

        currentRoom = data.room_code;

        displayRoomCode(currentRoom);

        showStatus("Room created successfully!", "success");

        showGameSection();

    });

    socket.on("room_joined", data => {

        currentRoom = data.room_code;

        displayRoomCode(currentRoom);

        showStatus("You joined the room!", "success");

        showGameSection();

    });

    socket.on("player_joined", data => {

        showStatus(
            data.player_name
                ? data.player_name + " joined the room!"
                : "Your friend joined the room!",
            "success"
        );

        updateOpponentStatus("Friend connected");

    });

    socket.on("round_result", data => {

        hasMoved = false;

        displayRoundResult(data);

        updateMoveButtons(false);

    });

    socket.on("opponent_left", () => {

        showStatus("Your opponent left the room.", "error");

        updateOpponentStatus("Waiting for opponent...");

    });

    socket.on("error", data => {

        const message =
            typeof data === "string"
                ? data
                : data?.message || "Something went wrong.";

        showStatus(message, "error");

    });

}


/* =========================================
   BUTTON EVENTS
========================================= */

function registerButtonEvents() {

    document.getElementById("createRoomBtn")
        ?.addEventListener("click", createRoom);

    document.getElementById("joinRoomBtn")
        ?.addEventListener("click", joinRoom);

    document.getElementById("leaveRoomBtn")
        ?.addEventListener("click", leaveRoom);

    document.getElementById("copyRoomBtn")
        ?.addEventListener("click", copyRoomCode);

    document.querySelectorAll(".choice-btn").forEach(button => {

        button.addEventListener("click", () => {

            makeMove(button.dataset.choice);

        });

    });

}


/* =========================================
   CREATE ROOM
========================================= */

function createRoom() {

    if (!socket?.connected) {
        showStatus("Connect to the server first.", "error");
        return;
    }

    playerName = getPlayerName();

    socket.emit("create_room", {
        player_name: playerName
    });

    showStatus("Creating your room...", "info");

}


/* =========================================
   JOIN ROOM
========================================= */

function joinRoom() {

    if (!socket?.connected) {
        showStatus("Connect to the server first.", "error");
        return;
    }

    const roomInput = document.getElementById("roomCode");

    const roomCode = roomInput?.value.trim().toUpperCase();

    if (!roomCode) {
        showStatus("Please enter a room code.", "error");
        return;
    }

    playerName = getPlayerName();

    socket.emit("join_room", {
        room_code: roomCode,
        player_name: playerName
    });

    showStatus("Joining room...", "info");

}


/* =========================================
   MAKE MOVE
========================================= */

function makeMove(choice) {

    if (!currentRoom) {
        showStatus("Join a room before playing.", "error");
        return;
    }

    if (!Object.prototype.hasOwnProperty.call(choices, choice)) {
        return;
    }

    if (hasMoved) {
        showStatus("You already selected your move.", "info");
        return;
    }

    if (!socket?.connected) {
        showStatus("Connection lost.", "error");
        return;
    }

    hasMoved = true;

    updateMoveButtons(true);

    const myChoice = document.getElementById("myChoice");

    if (myChoice) {
        myChoice.textContent = choices[choice];
    }

    socket.emit("make_move", {
        room_code: currentRoom,
        choice: choice
    });

    showStatus("Move submitted. Waiting for your friend...", "info");

}


/* =========================================
   DISPLAY ROUND RESULT
========================================= */

function displayRoundResult(data) {

    if (!data) return;

    const resultTitle = document.getElementById("resultTitle");
    const resultMessage = document.getElementById("resultMessage");

    const result = data.result;

    let title = "ROUND COMPLETE";
    let message = "The round has finished.";

    if (result === "win") {

        title = "🏆 YOU WIN!";
        message = "Great move! You won this round.";

    } else if (result === "loss") {

        title = "😢 YOU LOST";
        message = "Your friend won this round.";

    } else if (result === "draw") {

        title = "🤝 DRAW!";
        message = "Both players selected the same move.";

    }

    if (resultTitle) resultTitle.textContent = title;
    if (resultMessage) resultMessage.textContent = message;

    const opponentChoice = document.getElementById("opponentChoice");

    if (opponentChoice && data.opponent_choice) {

        opponentChoice.textContent =
            choices[data.opponent_choice] || "❔";

    }

    const myChoice = document.getElementById("myChoice");

    if (myChoice && data.player_choice) {

        myChoice.textContent =
            choices[data.player_choice] || "❔";

    }

    if (typeof data.player1_score === "number") {
        updateElement("player1Score", data.player1_score);
    }

    if (typeof data.player2_score === "number") {
        updateElement("player2Score", data.player2_score);
    }

    showStatus("Round finished!", "success");

}


/* =========================================
   LEAVE ROOM
========================================= */

function leaveRoom() {

    if (socket && currentRoom) {

        socket.emit("leave_room", {
            room_code: currentRoom
        });

    }

    currentRoom = null;
    hasMoved = false;

    updateMoveButtons(false);

    showStatus("You left the room.", "info");

    const gameSection = document.getElementById("gameSection");

    if (gameSection) {
        gameSection.hidden = true;
    }

}


/* =========================================
   COPY ROOM CODE
========================================= */

async function copyRoomCode() {

    if (!currentRoom) {
        showStatus("No room code available.", "error");
        return;
    }

    try {

        await navigator.clipboard.writeText(currentRoom);

        showStatus("Room code copied!", "success");

    } catch (error) {

        showStatus("Unable to copy room code.", "error");

    }

}


/* =========================================
   HELPER FUNCTIONS
========================================= */

function getPlayerName() {

    const input = document.getElementById("playerName");

    const name = input?.value.trim();

    return name ? name.slice(0, 20) : "Player";

}


function displayRoomCode(code) {

    updateElement("displayRoomCode", code);

}


function showGameSection() {

    const section = document.getElementById("gameSection");

    if (section) {
        section.hidden = false;
    }

}


function updateElement(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}


function updateOpponentStatus(message) {

    updateElement("opponentStatus", message);

}


function showStatus(message, type = "info") {

    const status = document.getElementById("onlineStatus");

    if (!status) {
        console.log(message);
        return;
    }

    status.textContent = message;
    status.dataset.type = type;

}


function updateMoveButtons(disabled) {

    document.querySelectorAll(".choice-btn").forEach(button => {

        button.disabled = disabled;

    });

}


/* =========================================
   EXPORT FUNCTIONS
========================================= */

window.createRoom = createRoom;
window.joinRoom = joinRoom;
window.makeMove = makeMove;
window.leaveRoom = leaveRoom;
window.copyRoomCode = copyRoomCode;
