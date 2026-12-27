
from flask import Blueprint, render_template, request, jsonify, session

from backend.game import (
    play_computer_game,
    play_friend_game,
    get_player_history
)

from backend.database import (
    get_leaderboard,
    get_player
)

main = Blueprint("main", __name__)


# -----------------------------------------
# HOME PAGE
# -----------------------------------------

@main.route("/")
def index():
    return render_template("index.html")


# -----------------------------------------
# COMPUTER GAME
# -----------------------------------------

@main.route("/computer")
def computer():
    return render_template("computer.html")


@main.route("/api/game/computer", methods=["POST"])
def computer_game_api():
    try:
        data = request.get_json(silent=True) or {}

        player_choice = data.get("choice", "")

        player_id = session.get("player_id")

        result = play_computer_game(
            player_choice=player_choice,
            player_id=player_id
        )

        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to process game."
        }), 500


# -----------------------------------------
# FRIEND GAME
# -----------------------------------------

@main.route("/friend")
def friend():
    return render_template("friend.html")


@main.route("/api/game/friend", methods=["POST"])
def friend_game_api():
    try:
        data = request.get_json(silent=True) or {}

        player1_choice = data.get("player1_choice", "")
        player2_choice = data.get("player2_choice", "")

        player_id = session.get("player_id")

        result = play_friend_game(
            player1_choice=player1_choice,
            player2_choice=player2_choice,
            player1_id=player_id
        )

        return jsonify(result), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to process friend game."
        }), 500


# -----------------------------------------
# ONLINE MULTIPLAYER PAGE
# -----------------------------------------

@main.route("/online")
def online():
    return render_template("online.html")


# -----------------------------------------
# ROOM PAGE
# -----------------------------------------

@main.route("/room")
def room():
    return render_template("room.html")


# -----------------------------------------
# LEADERBOARD
# -----------------------------------------

@main.route("/leaderboard")
def leaderboard():
    return render_template("leaderboard.html")


@main.route("/api/leaderboard", methods=["GET"])
def leaderboard_api():
    try:
        limit = request.args.get("limit", 20, type=int)

        players = get_leaderboard(limit)

        return jsonify({
            "success": True,
            "leaderboard": players
        }), 200

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to load leaderboard."
        }), 500


# -----------------------------------------
# PLAYER PROFILE
# -----------------------------------------

@main.route("/api/profile", methods=["GET"])
def profile_api():
    try:
        player_id = session.get("player_id")

        if not player_id:
            return jsonify({
                "success": False,
                "message": "Please log in first."
            }), 401

        player = get_player(player_id)

        if not player:
            session.pop("player_id", None)

            return jsonify({
                "success": False,
                "message": "Player not found."
            }), 404

        return jsonify({
            "success": True,
            "player": player
        }), 200

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to load profile."
        }), 500


# -----------------------------------------
# MATCH HISTORY
# -----------------------------------------

@main.route("/api/history", methods=["GET"])
def history_api():
    try:
        player_id = session.get("player_id")

        if not player_id:
            return jsonify({
                "success": False,
                "message": "Please log in first."
            }), 401

        history = get_player_history(player_id)

        return jsonify({
            "success": True,
            "history": history
        }), 200

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to load match history."
        }), 500


# -----------------------------------------
# HEALTH CHECK
# -----------------------------------------

@main.route("/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "RPS ARENA backend is running!"
    })


# -----------------------------------------
# 404 ERROR
# -----------------------------------------

@main.app_errorhandler(404)
def page_not_found(error):
    return jsonify({
        "success": False,
        "message": "Page not found."
    }), 404
