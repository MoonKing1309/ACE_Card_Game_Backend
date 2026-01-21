const express = require('express');
const { v4: uuidv4 } = require('uuid');
const storage = require('../utils/storage');

const router = express.Router();

// Join a room (create it if missing). Body: { username, code }
router.post('/join', async (req, res) => {
  const { username, code } = req.body || {};
  if (!username || !code) return res.status(400).json({ message: 'Missing username or code' });

  const roomId = String(code).trim().toUpperCase();
  try {
    let room = await storage.getRoom(roomId);
    if (!room) {
      room = {
        id: roomId,
        players: [],
        gameState: null,
        createdAt: Date.now()
      };
    }

    let player = room.players.find(p => p.name === username);
    if (!player) {
      player = { id: uuidv4(), name: username, joinedAt: Date.now() };
      room.players.push(player);
    }

    // always issue a session token so clients can identify their session
    const token = uuidv4();
    player.token = token;

    await storage.saveRoom(room);

    res.json({ gameId: room.id, playerId: player.id, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a room explicitly. Body: { code }
router.post('/create', async (req, res) => {
  const { code } = req.body || {};
  if (!code) return res.status(400).json({ message: 'Missing code' });
  const roomId = String(code).trim().toUpperCase();
  try {
    let room = await storage.getRoom(roomId);
    if (room) return res.status(409).json({ message: 'Room already exists' });
    room = { id: roomId, players: [], gameState: null, createdAt: Date.now() };
    await storage.saveRoom(room);
    res.status(201).json({ gameId: roomId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get room information
router.get('/:roomId', async (req, res) => {
  const { roomId } = req.params;
  try {
    const room = await storage.getRoom(roomId.toUpperCase());
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json(room);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update room game state (simple replacement). Body: { token, gameState }
router.post('/:roomId/state', async (req, res) => {
  const { roomId } = req.params;
  const { token, gameState } = req.body || {};
  if (!token) return res.status(400).json({ message: 'Missing token' });
  try {
    const room = await storage.getRoom(roomId.toUpperCase());
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const player = room.players.find(p => p.token === token);
    if (!player) return res.status(403).json({ message: 'Invalid token' });

    room.gameState = gameState;
    room.lastUpdated = Date.now();
    await storage.saveRoom(room);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
