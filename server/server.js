require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');
const db = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const initChat = require('./sockets/chat');

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_URL, credentials: true } });
app.set('io', io);

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/friends', require('./routes/friends'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/follows', require('./routes/follows'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/stories', require('./routes/stories'));

app.use(notFound);
app.use(errorHandler);
initChat(io);

db.query('SELECT 1')
  .then(() => server.listen(PORT, () => console.log(`CONNECT server running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Cannot connect to MySQL. Check your .env and that schema.sql was run.\n', err.message);
    process.exit(1);
  });
