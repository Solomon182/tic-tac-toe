# Tic-Tac-Toe — Flask API + browser-only game

- Two players (X/O) play locally in **one browser**.
- Browser handles the moves, turn validation, wins/draws, and **current-match score** (saved in `localStorage`).
- Flask has **only two API endpoints**. All-time wins are stored in server-side SQLite (`wins.sqlite3`).
- Browser fetches `GET /wins` immediately and **every 3 seconds**. When somebody wins, it increments the local score immediately and sends `POST /win/x` or `/win/o`.
- The `GET /` and `/static/...` routes serve web files; they are not game API routes.

## Run with pip

From the project root:

```sh
python3 -m venv .venv
source .venv/bin/activate  # Windows PowerShell: .venv\\Scripts\\Activate.ps1
python -m pip install -r server/requirements.txt
python -m flask --app server.main:app run --debug
```

Open **http://127.0.0.1:5000**.

## API

| Method | Route | Behavior |
|---|---|---|
| `GET` | `/wins` | Returns `{"x": 0, "o": 0}` with stored overall counters |
| `POST` | `/win/x` | Atomically increment X's overall wins and return both counters |
| `POST` | `/win/o` | Atomically increment O's overall wins and return both counters |

`POST /win/<player>` accepts upper/lowercase X or O and returns HTTP 400 for invalid players. The server **does not** validate Tic-Tac-Toe moves or winners; the client determines winners.

```sh
curl http://127.0.0.1:5000/wins
curl -X POST http://127.0.0.1:5000/win/x
curl http://127.0.0.1:5000/wins
```

## Important limitation

Since wins are reported by the browser without login, game proof, or idempotency keys, any API client can increment a counter. Network errors after a successful POST can also cause a duplicate increment if retried. This implementation is suitable for a learning/demo app, **not a tamper-proof leaderboard**. The browser avoids intentional repeat submissions during normal play, but cannot guarantee exactly-once delivery under network failures. Browser match state is per browser storage; the Flask totals are shared across browsers and persist across server restarts.

## Automated tests

```sh
python -m pip install -r server/requirements.txt pytest
python -m pytest -q
```
Woodpecker CI test
