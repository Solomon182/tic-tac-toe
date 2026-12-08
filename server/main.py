"""Tic-Tac-Toe win counter.

The browser owns gameplay and current-match scores. Flask stores only the
all-time win totals in SQLite. API: POST /win/<player> and GET /wins.
"""
from pathlib import Path
import sqlite3

from flask import Flask, jsonify, send_from_directory

ROOT = Path(__file__).resolve().parent.parent
CLIENT_DIR = ROOT / "client"
app = Flask(__name__, static_folder=str(CLIENT_DIR), static_url_path="/static")
app.config["SCORE_DB"] = str(ROOT / "wins.sqlite3")


def connect_db():
    db = sqlite3.connect(app.config["SCORE_DB"], timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS wins (player TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0)")
    db.execute("INSERT OR IGNORE INTO wins(player, count) VALUES ('x', 0), ('o', 0)")
    db.commit()
    return db


def totals(db):
    return dict(db.execute("SELECT player, count FROM wins ORDER BY player").fetchall())


@app.post("/win/<player>")
def record_win(player):
    player = player.lower()
    if player not in {"x", "o"}:
        return jsonify({"error": "player must be x or o"}), 400
    with connect_db() as db:
        db.execute("UPDATE wins SET count = count + 1 WHERE player = ?", (player,))
        db.commit()
        result = totals(db)
    return jsonify(result)


@app.get("/wins")
def get_wins():
    with connect_db() as db:
        return jsonify(totals(db))


@app.get("/")
def index():
    return send_from_directory(CLIENT_DIR, "index.html")


if __name__ == "__main__":
    app.run(debug=True)
