# ACE Card Game — Backend

Minimal Express backend used by the frontend for creating/joining persistent rooms.

Quick start

1. Change to backend folder:

```bash
cd backend
```

2. Install dependencies:

```bash
npm install
```

3. Run server:

```bash
npm start
```

The server listens on `PORT` env or `4000` by default.

API (minimal)

- POST `/api/games/join` — body `{ username, code }` → `{ gameId, playerId, token }`
- POST `/api/games/create` — body `{ code }` → 201 `{ gameId }`
- GET `/api/games/:roomId` — get room data
- POST `/api/games/:roomId/state` — body `{ token, gameState }` to save game state

Persistence: simple JSON files in `backend/data/*.json`.

Render / Production notes

- For hosting on Render, use a managed Postgres database and set the `DATABASE_URL` environment variable for the service. When `DATABASE_URL` is present the backend will store rooms in Postgres using a `rooms` table with JSONB columns.
- The app will create the table automatically on first connect, but you can also create it manually with:

```sql
CREATE TABLE IF NOT EXISTS rooms (
	id TEXT PRIMARY KEY,
	players JSONB,
	game_state JSONB,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

Environment variables:
- `DATABASE_URL` — Postgres connection string (Render provides this for managed DBs).
- `PORT` — server port (optional, defaults to 4000).

If `DATABASE_URL` is not set, the server falls back to storing JSON files in `backend/data/` (useful for local development).
