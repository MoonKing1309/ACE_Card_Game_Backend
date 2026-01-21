const express = require('express');
const cors = require('cors');
const path = require('path');

const gamesRouter = require('./routes/games');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/games', gamesRouter);

// If frontend build exists, serve it
const buildPath = path.join(__dirname, '..', 'frontend', 'build');
app.use(express.static(buildPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(buildPath, 'index.html'), (err) => {
    if (err) res.status(404).end();
  });
});

// health check for Render or load balancers
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: Date.now() });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`ACE backend listening on ${PORT}`));
