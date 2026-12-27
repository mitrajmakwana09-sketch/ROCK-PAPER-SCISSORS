
import random

from backend.database import save_match, get_match_history


# Available game choices
CHOICES = ("rock", "paper", "scissors")


def get_computer_choice():
    """Generate a random computer choice."""
    return random.choice(CHOICES)


def determine_winner(player_choice, opponent_choice):
    """Determine the result of a Rock Paper Scissors round."""

    player_choice = player_choice.lower().strip()
    opponent_choice = opponent_choice.lower().strip()

    if player_choice not in CHOICES:
        raise ValueError("Invalid player choice.")

    if opponent_choice not in CHOICES:
        raise ValueError("Invalid opponent choice.")

    if player_choice == opponent_choice:
        return "draw"

    winning_combinations = {
        ("rock", "scissors"),
        ("paper", "rock"),
        ("scissors", "paper")
    }

    if (player_choice, opponent_choice) in winning_combinations:
        return "win"

    return "loss"


def play_computer_game(player_choice, player_id=None):
    """Play one round against the computer."""

    player_choice = player_choice.lower().strip()

    if player_choice not in CHOICES:
        raise ValueError(
            "Choose rock, paper, or scissors."
        )

    computer_choice = get_computer_choice()

    result = determine_winner(
        player_choice,
        computer_choice
    )

    # Save match only for registered players
    if player_id is not None:
        save_match(
            player_id=player_id,
            opponent_name="Computer",
            game_mode="computer",
            player_choice=player_choice,
            opponent_choice=computer_choice,
            result=result
        )

    return {
        "success": True,
        "game_mode": "computer",
        "player_choice": player_choice,
        "computer_choice": computer_choice,
        "result": result,
        "message": get_result_message(result)
    }


def play_friend_game(
    player1_choice,
    player2_choice,
    player1_id=None
):
    """Play a local two-player game."""

    result = determine_winner(
        player1_choice,
        player2_choice
    )

    # Save the match for player 1 if registered
    if player1_id is not None:
        save_match(
            player_id=player1_id,
            opponent_name="Friend",
            game_mode="friend",
            player_choice=player1_choice,
            opponent_choice=player2_choice,
            result=result
        )

    return {
        "success": True,
        "game_mode": "friend",
        "player1_choice": player1_choice,
        "player2_choice": player2_choice,
        "result": result,
        "message": get_result_message(result)
    }


def get_result_message(result):
    """Return a readable result message."""

    messages = {
        "win": "Congratulations! You won!",
        "loss": "Good try! Better luck next round!",
        "draw": "It's a draw! Try again!"
    }

    return messages[result]


def get_player_history(player_id, limit=20):
    """Get a player's match history."""

    return get_match_history(
        player_id=player_id,
        limit=limit
    )


if __name__ == "__main__":

    print("===== RPS ARENA GAME TEST =====")

    player = "rock"
    computer = get_computer_choice()

    result = determine_winner(player, computer)

    print("Player:", player)
    print("Computer:", computer)
    print("Result:", result)
    print("Message:", get_result_message(result))
