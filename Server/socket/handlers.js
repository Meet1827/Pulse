const jwt     = require('jsonwebtoken');
const Message = require('../models/Message');

module.exports = (io) => {

  // ── Socket auth middleware ──────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error: no token'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌  Socket connected: ${socket.userId}`);

    socket.on('join-room',  (roomId) => socket.join(roomId));
    socket.on('leave-room', (roomId) => socket.leave(roomId));

    // ── Send message ──────────────────────────────────
    socket.on('send-message', async (data) => {
      try {
        const { roomId, content = '', type = 'text', audioUrl = '' } = data;
        const message = await Message.create({ roomId, sender: socket.userId, type, content, audioUrl });
        const populated = await Message.findById(message._id).populate('sender', 'username avatar');
        io.to(roomId).emit('new-message', populated);
      } catch (err) { console.error('send-message error:', err.message); }
    });

    // ── Typing indicators ─────────────────────────────
    socket.on('typing',      ({ roomId, username }) => socket.to(roomId).emit('typing',      { userId: socket.userId, username }));
    socket.on('stop-typing', ({ roomId })           => socket.to(roomId).emit('stop-typing', { userId: socket.userId }));

    // ── Delete / unsend message ───────────────────────
    socket.on('delete-message', async ({ messageId, roomId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg || msg.sender.toString() !== socket.userId.toString()) return;
        msg.deleted = true;
        await msg.save();
        io.to(roomId).emit('message-deleted', messageId);
      } catch (err) { console.error('delete-message error:', err.message); }
    });

    // ── React / unreact to message ────────────────────
    socket.on('react-message', async ({ messageId, roomId, emoji }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;

        const sameEmojiIdx = msg.reactions.findIndex(
          r => r.userId.toString() === socket.userId.toString() && r.emoji === emoji
        );

        if (sameEmojiIdx !== -1) {
          // Tapped the same emoji again → remove it (unreact)
          msg.reactions.splice(sameEmojiIdx, 1);
        } else {
          // Different emoji → remove any previous reaction by this user, then add new one
          msg.reactions = msg.reactions.filter(
            r => r.userId.toString() !== socket.userId.toString()
          );
          msg.reactions.push({ userId: socket.userId, emoji });
        }

        await msg.save();
        io.to(roomId).emit('message-reacted', { messageId, reactions: msg.reactions });
      } catch (err) { console.error('react-message error:', err.message); }
    });

    socket.on('disconnect', () => console.log(`🔌  Socket disconnected: ${socket.userId}`));
  });
};
