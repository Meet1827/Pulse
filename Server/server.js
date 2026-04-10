const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes    = require('./routes/auth');
const roomRoutes    = require('./routes/rooms');
const messageRoutes = require('./routes/messages');
const uploadRoutes  = require('./routes/upload');
const socketHandlers = require('./socket/handlers');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: false
  }
});

// ── Middleware ────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());

// Serve uploaded voice files and avatars as static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/rooms',    roomRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/upload',   uploadRoutes);

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok', name: 'Pulse API' }));

// ── Socket.IO ─────────────────────────────────────────
socketHandlers(io);

// ── MongoDB + Listen ──────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅  MongoDB connected');
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀  Pulse server running on http://localhost:${PORT}`);
      console.log(`🌐  Network access: http://10.138.13.71:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌  MongoDB connection error:', err.message);
    process.exit(1);
  });
