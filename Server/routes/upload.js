const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const auth    = require('../middleware/auth');

const router = express.Router();

// ── Ensure upload dirs exist ──────────────────────────
const uploadsDir = path.join(__dirname, '../uploads');
const avatarsDir = path.join(__dirname, '../uploads/avatars');
[uploadsDir, avatarsDir].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

// ── Voice upload ──────────────────────────────────────
const voiceStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename:    (_req, _file, cb) => {
    cb(null, `voice-${Date.now()}-${Math.random().toString(36).slice(2)}.webm`);
  }
});
const voiceUpload = multer({
  storage:    voiceStorage,
  limits:     { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype.startsWith('audio/') ? cb(null, true) : cb(new Error('Audio only'))
});

router.post('/voice', auth, voiceUpload.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No audio uploaded' });
  const audioUrl = `${process.env.SERVER_URL || 'http://localhost:5000'}/uploads/${req.file.filename}`;
  res.json({ audioUrl });
});

// ── Avatar upload ─────────────────────────────────────
const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarsDir),
  filename:    (req, file, cb) => {
    const ext = file.originalname.split('.').pop() || 'jpg';
    cb(null, `avatar-${req.userId}-${Date.now()}.${ext}`);
  }
});
const avatarUpload = multer({
  storage:    avatarStorage,
  limits:     { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Images only'))
});

router.post('/avatar', auth, avatarUpload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
  const avatarUrl = `${process.env.SERVER_URL || 'http://localhost:5000'}/uploads/avatars/${req.file.filename}`;
  res.json({ avatarUrl });
});

module.exports = router;
