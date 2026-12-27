
import sqlite3
from pathlib import Path
from contextlib import contextmanager

# Database location
BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
DATABASE_DIR.mkdir(exist_ok=True)

DATABASE_PATH = DATABASE_DIR / "rps_arena.db"


@contextmanager
def get_db_connection():
    """Create and safely close a database connection."""
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db():
    """Create all required database tables."""

    with get_db_connection() as conn:

        # Players table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT UNIQUE,
                password_hash TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Game matches table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS matches (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_id INTEGER,
                opponent_name TEXT NOT NULL,
                game_mode TEXT NOT NULL,
                player_choice TEXT,
                opponent_choice TEXT,
                result TEXT NOT NULL,
                played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (player_id)
                    REFERENCES players(id)
                    ON DELETE SET NULL
            )
        """)

        # Leaderboard table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS leaderboard (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_id INTEGER NOT NULL UNIQUE,
                wins INTEGER DEFAULT 0,
                losses INTEGER DEFAULT 0,
                draws INTEGER DEFAULT 0,
                total_games INTEGER DEFAULT 0,
                FOREIGN KEY (player_id)
                    REFERENCES players(id)
                    ON DELETE CASCADE
            )
        """)

        # Rooms table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS rooms (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                room_code TEXT NOT NULL UNIQUE,
                host_id INTEGER,
                status TEXT DEFAULT 'waiting',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (host_id)
                    REFERENCES players(id)
                    ON DELETE SET NULL
            )
        """)

        # Room participants
        conn.execute("""
            CREATE TABLE IF NOT EXISTS room_players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                room_id INTEGER NOT NULL,
                player_id INTEGER,
                guest_name TEXT,
                joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (room_id)
                    REFERENCES rooms(id)
                    ON DELETE CASCADE,
                FOREIGN KEY (player_id)
                    REFERENCES players(id)
                    ON DELETE SET NULL
            )
        """)

    print("RPS ARENA database initialized successfully!")


def add_player(username, email=None, password_hash=None):
    """Add a new player."""

    with get_db_connection() as conn:
        cursor = conn.execute("""
            INSERT INTO players (username, email, password_hash)
            VALUES (?, ?, ?)
        """, (username, email, password_hash))

        player_id = cursor.lastrowid

        conn.execute("""
            INSERT INTO leaderboard (player_id)
            VALUES (?)
        """, (player_id,))

        return player_id


def get_player(player_id):
    """Get player information."""

    with get_db_connection() as conn:
        player = conn.execute("""
            SELECT id, username, email, created_at
            FROM players
            WHERE id = ?
        """, (player_id,)).fetchone()

        return dict(player) if player else None


def save_match(
    player_id,
    opponent_name,
    game_mode,
    player_choice,
    opponent_choice,
    result
):
    """Save a completed match and update leaderboard."""

    if result not in ("win", "loss", "draw"):
        raise ValueError("Result must be win, loss, or draw.")

    with get_db_connection() as conn:

        conn.execute("""
            INSERT INTO matches (
                player_id,
                opponent_name,
                game_mode,
                player_choice,
                opponent_choice,
                result
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            player_id,
            opponent_name,
            game_mode,
            player_choice,
            opponent_choice,
            result
        ))

        if player_id is not None:
            if not conn.execute(
                "SELECT id FROM players WHERE id = ?",
                (player_id,)
            ).fetchone():
                raise ValueError("Player does not exist.")

            conn.execute("""
                UPDATE leaderboard
                SET
                    wins = wins + ?,
                    losses = losses + ?,
                    draws = draws + ?,
                    total_games = total_games + 1
                WHERE player_id = ?
            """, (
                int(result == "win"),
                int(result == "loss"),
                int(result == "draw"),
                player_id
            ))


def get_leaderboard(limit=20):
    """Get players ranked by wins."""

    limit = max(1, min(int(limit), 100))

    with get_db_connection() as conn:
        rows = conn.execute("""
            SELECT
                players.id,
                players.username,
                leaderboard.wins,
                leaderboard.losses,
                leaderboard.draws,
                leaderboard.total_games
            FROM leaderboard
            JOIN players
                ON players.id = leaderboard.player_id
            ORDER BY
                leaderboard.wins DESC,
                leaderboard.total_games DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return [dict(row) for row in rows]


def get_match_history(player_id, limit=20):
    """Get recent matches for a player."""

    limit = max(1, min(int(limit), 100))

    with get_db_connection() as conn:
        rows = conn.execute("""
            SELECT *
            FROM matches
            WHERE player_id = ?
            ORDER BY played_at DESC
            LIMIT ?
        """, (player_id, limit)).fetchall()

        return [dict(row) for row in rows]


if __name__ == "__main__":
    init_db()
