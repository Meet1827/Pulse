const express = require('express');
const Message = require('../models/Message');
const auth    = require('../middleware/auth');

const router = express.Router();

// ── Get messages for a room ───────────────────────────
router.get('/:roomId', auth, async (req, res) => {
  try {
    const messages = await Message.find({ roomId: req.params.roomId })
      .populate('sender', 'username avatar')
      .sort({ createdAt: 1 })
      .limit(200);
    res.json(messages);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Soft-delete a message ─────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Message not found' });

    if (message.sender.toString() !== req.userId.toString())
      return res.status(403).json({ message: 'You can only delete your own messages' });

    message.deleted = true;
    await message.save();
    res.json({ message: 'Message deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
