
import random
import string

from flask import request
from flask_socketio import SocketIO, emit, join_room, leave_room

from backend.game import determine_winner


socketio = SocketIO(
    cors_allowed_origins=[],
    async_mode="threading"
)

# Active rooms stored in memory
rooms = {}

VALID_CHOICES = {"rock", "paper", "scissors"}


def generate_room_code():
    """Generate a unique six-character room code."""

    while True:
        code = "".join(
            random.choices(string.ascii_uppercase + string.digits, k=6)
        )

        if code not in rooms:
            return code


def register_multiplayer_events(app):
    """Attach SocketIO to Flask application."""

    socketio.init_app(app)

    @socketio.on("create_room")
    def create_room(data=None):
        data = data or {}

        player_name = str(
            data.get("player_name", "Player 1")
        ).strip()[:20]

        room_code = generate_room_code()
        sid = request.sid

        rooms[room_code] = {
            "players": {
                sid: {
                    "name": player_name,
                    "choice": None
                }
            },
            "status": "waiting",
            "scores": {
                sid: 0
            }
        }

        join_room(room_code)

        emit("room_created", {
            "success": True,
            "room_code": room_code,
            "player_name": player_name,
            "message": "Room created successfully!"
        })

    @socketio.on("join_room")
    def join_game_room(data):
        data = data or {}

        room_code = str(
            data.get("room_code", "")
        ).strip().upper()

        player_name = str(
            data.get("player_name", "Player 2")
        ).strip()[:20]

        room = rooms.get(room_code)

        if not room:
            emit("error_message", {
                "message": "Room not found."
            })
            return

        if room["status"] != "waiting":
            emit("error_message", {
                "message": "This room is not available."
            })
            return

        if len(room["players"]) >= 2:
            emit("error_message", {
                "message": "Room is full."
            })
            return

        sid = request.sid

        room["players"][sid] = {
            "name": player_name,
            "choice": None
        }

        room["scores"][sid] = 0
        room["status"] = "playing"

        join_room(room_code)

        emit("room_joined", {
            "success": True,
            "room_code": room_code,
            "player_name": player_name,
            "message": "Joined room successfully!"
        })

        emit("game_started", {
            "players": [
                player["name"]
                for player in room["players"].values()
            ],
            "message": "Both players are ready!"
        }, to=room_code)

    @socketio.on("make_move")
    def make_move(data):
        data = data or {}

        room_code = str(
            data.get("room_code", "")
        ).strip().upper()

        choice = str(
            data.get("choice", "")
        ).strip().lower()

        sid = request.sid
        room = rooms.get(room_code)

        if not room or sid not in room["players"]:
            emit("error_message", {
                "message": "You are not in this room."
            })
            return

        if room["status"] != "playing":
            emit("error_message", {
                "message": "The game is not active."
            })
            return

        if choice not in VALID_CHOICES:
            emit("error_message", {
                "message": "Invalid game choice."
            })
            return

        if room["players"][sid]["choice"] is not None:
            emit("error_message", {
                "message": "You have already selected a move."
            })
            return

        room["players"][sid]["choice"] = choice

        emit("move_received", {
            "message": "Your move has been received."
        })

        if all(
            player["choice"] is not None
            for player in room["players"].values()
        ):
            player_ids = list(room["players"].keys())

            player1 = room["players"][player_ids[0]]
            player2 = room["players"][player_ids[1]]

            result = determine_winner(
                player1["choice"],
                player2["choice"]
            )

            if result == "win":
                room["scores"][player_ids[0]] += 1
            elif result == "loss":
                room["scores"][player_ids[1]] += 1

            emit("round_result", {
                "player1": {
                    "name": player1["name"],
                    "choice": player1["choice"],
                    "score": room["scores"][player_ids[0]]
                },
                "player2": {
                    "name": player2["name"],
                    "choice": player2["choice"],
                    "score": room["scores"][player_ids[1]]
                },
                "result": result,
                "message": (
                    "Player 1 wins!"
                    if result == "win"
                    else "Player 2 wins!"
                    if result == "loss"
                    else "It's a draw!"
                )
            }, to=room_code)

            # Reset choices for next round
            for player in room["players"].values():
                player["choice"] = None

    @socketio.on("leave_room")
    def leave_game_room(data):
        data = data or {}

        room_code = str(
            data.get("room_code", "")
        ).strip().upper()

        sid = request.sid
        room = rooms.get(room_code)

        if room and sid in room["players"]:
            leave_room(room_code)

            del room["players"][sid]
            room["scores"].pop(sid, None)

            if room["players"]:
                room["status"] = "waiting"

                for player in room["players"].values():
                    player["choice"] = None

                emit("player_left", {
                    "message": "The other player left the room."
                }, to=room_code)
            else:
                rooms.pop(room_code, None)

    @socketio.on("disconnect")
    def handle_disconnect(reason=None):
        sid = request.sid

        for room_code, room in list(rooms.items()):
            if sid in room["players"]:
                del room["players"][sid]
                room["scores"].pop(sid, None)

                if room["players"]:
                    room["status"] = "waiting"

                    for player in room["players"].values():
                        player["choice"] = None

                    emit("player_left", {
                        "message": "Your opponent disconnected."
                    }, to=room_code)
                else:
                    rooms.pop(room_code, None)

                break

    return socketio
