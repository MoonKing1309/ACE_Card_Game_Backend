const fs = require('fs').promises;
const path = require('path');

// If a DATABASE_URL is provided (e.g. Render managed Postgres), prefer PG storage.
const DATABASE_URL = process.env.DATABASE_URL;
let pgClient = null;
if (DATABASE_URL) {
  const { Client } = require('pg');
  pgClient = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  pgClient.connect().then(async () => {
    // ensure table exists
    await pgClient.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id TEXT PRIMARY KEY,
        players JSONB,
        game_state JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      )
    `);
  }).catch((err) => {
    console.error('pg connect error', err);
    pgClient = null;
  });
}

const dataDir = path.join(__dirname, '..', 'data');

async function ensureDataDir() {
  await fs.mkdir(dataDir, { recursive: true });
}

function roomFilePath(roomId) {
  // sanitize simple room id usage
  return path.join(dataDir, `${roomId}.json`);
}

async function getRoom(roomId) {
  if (pgClient) {
    try {
      const res = await pgClient.query('SELECT id, players, game_state, created_at, updated_at FROM rooms WHERE id = $1', [roomId]);
      if (res.rowCount === 0) return null;
      const row = res.rows[0];
      return { id: row.id, players: row.players || [], gameState: row.game_state || null, createdAt: row.created_at, updatedAt: row.updated_at };
    } catch (err) {
      console.error('pg getRoom error', err);
      // fall through to file
    }
  }

  await ensureDataDir();
  const p = roomFilePath(roomId);
  try {
    const txt = await fs.readFile(p, 'utf8');
    return JSON.parse(txt);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function saveRoom(room) {
  if (pgClient) {
    try {
      await pgClient.query(
        `INSERT INTO rooms(id, players, game_state, created_at, updated_at)
         VALUES($1, $2, $3, now(), now())
         ON CONFLICT (id) DO UPDATE SET players = EXCLUDED.players, game_state = EXCLUDED.game_state, updated_at = now()`,
        [room.id, room.players || [], room.gameState || null]
      );
      return room;
    } catch (err) {
      console.error('pg saveRoom error', err);
      // fall through to file save
    }
  }

  await ensureDataDir();
  const p = roomFilePath(room.id);
  await fs.writeFile(p, JSON.stringify(room, null, 2), 'utf8');
  return room;
}

async function listRooms() {
  if (pgClient) {
    try {
      const res = await pgClient.query('SELECT id FROM rooms');
      return res.rows.map((r) => r.id);
    } catch (err) {
      console.error('pg listRooms error', err);
    }
  }

  await ensureDataDir();
  const files = await fs.readdir(dataDir);
  return files.filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, ''));
}

module.exports = { getRoom, saveRoom, listRooms };
