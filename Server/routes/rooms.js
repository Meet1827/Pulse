const express  = require('express');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');
const Room     = require('../models/Room');
const Message  = require('../models/Message');
const User     = require('../models/User');
const auth     = require('../middleware/auth');

const router = express.Router();

const genToken = () => crypto.randomBytes(20).toString('hex');

// ── Search users ─────────────────────────────────
router.get('/users/search', auth, async (req, res) => {
  try {
    const { q = '', forGroup = 'false' } = req.query;
    const filter = {
      username: { $regex: q, $options: 'i' },
      _id:      { $ne: req.userId }
    };
    // When searching to ADD to a group, allow all users.
    // When searching to start a DM, only show users who allow DMs.
    if (forGroup !== 'true') filter.allowDMs = true;

    const users = await User.find(filter)
      .select('_id username avatar status allowDMs').limit(10);
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Create / get DM room ──────────────────────────────
router.post('/dm/:targetUserId', auth, async (req, res) => {
  try {
    const members = [req.userId, req.params.targetUserId].sort();

    // Check existing DM first
    let room = await Room.findOne({ isGroup: false, members: { $all: members, $size: 2 } })
      .populate('members', 'username avatar email allowDMs');

    if (!room) {
      const target = await User.findById(req.params.targetUserId);
      if (!target) return res.status(404).json({ message: 'User not found' });

      // Respect target's DM preference — unless it's the user messaging themselves
      if (!target.allowDMs && target._id.toString() !== req.userId.toString())
        return res.status(403).json({ message: `${target.username} is not accepting direct messages.` });

      room = await Room.create({
        name:       target.username,
        isGroup:    false,
        members,
        admin:      req.userId,
        shareToken: genToken()
      });
      room = await room.populate('members', 'username avatar email');
    }
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Create group room ─────────────────────────────────
router.post('/group', auth, async (req, res) => {
  try {
    const { name, memberIds = [], isPublic = false, password } = req.body;
    if (!name) return res.status(400).json({ message: 'Group name is required' });

    let hashedPwd = null;
    if (!isPublic && password) hashedPwd = await bcrypt.hash(password, 10);

    const members = [...new Set([req.userId.toString(), ...memberIds.map(String)])];

    const room = await Room.create({
      name,
      isGroup:    true,
      isPublic,
      password:   hashedPwd,
      members,
      admin:      req.userId,
      shareToken: genToken()
    });

    await room.populate('members', 'username avatar');
    res.status(201).json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Get my rooms ──────────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.userId })
      .populate('members', 'username avatar')
      .populate('admin',   'username')
      .sort({ updatedAt: -1 });
    res.json(rooms);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Discover public rooms ─────────────────────────────
router.get('/public', auth, async (req, res) => {
  try {
    const rooms = await Room.find({ isPublic: true, isGroup: true })
      .populate('members', '_id username')
      .populate('admin',   'username')
      .select('-password');
    res.json(rooms);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Preview room by share token (no auth needed) ──────
router.get('/preview/:token', async (req, res) => {
  try {
    const room = await Room.findOne({ shareToken: req.params.token })
      .populate('members', '_id');
    if (!room) return res.status(404).json({ message: 'Room not found' });

    res.json({
      name:              room.name,
      isGroup:           room.isGroup,
      isPublic:          room.isPublic,
      memberCount:       room.members.length,
      requiresPassword:  !!room.password,
      shareToken:        room.shareToken
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Join via share token ──────────────────────────────
router.post('/join/:token', auth, async (req, res) => {
  try {
    const { password } = req.body;
    const room = await Room.findOne({ shareToken: req.params.token });
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const isMember = room.members.map(String).includes(req.userId.toString());
    if (isMember) {
      await room.populate('members', 'username avatar');
      return res.json(room);
    }

    if (room.password) {
      if (!password)
        return res.status(401).json({ message: 'Password required', requiresPassword: true });
      const match = await bcrypt.compare(password, room.password);
      if (!match)
        return res.status(401).json({ message: 'Incorrect password', requiresPassword: true });
    }

    room.members.push(req.userId);
    await room.save();
    await room.populate('members', 'username avatar');
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Search rooms by name (PUBLIC ONLY) ─────────────────
router.get('/search', auth, async (req, res) => {
  try {
    const { q = '' } = req.query;
    // ⚠️  Only public rooms are discoverable.
    // Private rooms are NEVER returned here, even if the searcher is a member.
    const roomsRaw = await Room.find({
      isGroup:  true,
      isPublic: true,          // ← THE fix
      name:     { $regex: q, $options: 'i' }
    })
    .populate('members', '_id username avatar')
    .populate('admin', 'username')
    .lean();

    const result = roomsRaw.map(r => ({
      _id:              r._id,
      name:             r.name,
      isGroup:          r.isGroup,
      isPublic:         r.isPublic,
      memberCount:      r.members.length,
      admin:            r.admin,
      shareToken:       r.shareToken,
      requiresPassword: !!r.password,
      isMember:         r.members.some(m => m._id.toString() === req.userId.toString())
    }));

    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Join room by ID with optional password ────────────
router.post('/join-by-id/:roomId', auth, async (req, res) => {
  try {
    const { password } = req.body;
    const room = await Room.findById(req.params.roomId);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const isMember = room.members.map(String).includes(req.userId.toString());
    if (isMember) {
      await room.populate('members', 'username avatar');
      return res.json(room);
    }

    if (room.password) {
      if (!password)
        return res.status(401).json({ message: 'Password required', requiresPassword: true });
      const match = await bcrypt.compare(password, room.password);
      if (!match)
        return res.status(401).json({ message: 'Incorrect password', requiresPassword: true });
    }

    room.members.push(req.userId);
    await room.save();
    await room.populate('members', 'username avatar');
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Get single room ───────────────────────────────────
router.get('/:id', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('members', 'username avatar')
      .populate('admin',   'username');
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const isMember = room.members.some(m => m._id.toString() === req.userId.toString());
    if (!isMember) return res.status(403).json({ message: 'Not a member of this room' });

    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Delete room (admin only) ──────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    if (room.admin.toString() !== req.userId.toString())
      return res.status(403).json({ message: 'Only the admin can delete this room' });

    await Message.deleteMany({ roomId: room._id });
    await Room.findByIdAndDelete(room._id);
    res.json({ message: 'Room deleted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Add member to group (admin only) ─────────────────
router.post('/:id/members', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId is required' });

    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (!room.isGroup) return res.status(400).json({ message: 'Cannot add members to a DM' });
    if (room.admin.toString() !== req.userId.toString())
      return res.status(403).json({ message: 'Only admin can add members' });

    if (room.members.map(String).includes(userId))
      return res.status(400).json({ message: 'User is already a member' });

    room.members.push(userId);
    await room.save();
    await room.populate('members', 'username avatar');
    await room.populate('admin', 'username');
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Update room settings (admin only) ────────────────
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, isPublic, password, removePassword } = req.body;
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (!room.isGroup)
      return res.status(400).json({ message: 'Cannot edit DM settings' });
    if (room.admin.toString() !== req.userId.toString())
      return res.status(403).json({ message: 'Only the admin can edit settings' });

    if (name && name.trim()) room.name = name.trim();
    if (isPublic !== undefined) room.isPublic = isPublic;
    if (removePassword) {
      room.password = null;
    } else if (password) {
      room.password = await bcrypt.hash(password, 10);
    }

    await room.save();
    await room.populate('members', 'username avatar');
    await room.populate('admin', 'username');
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Leave a room / hide a DM ─────────────────────────
router.post('/:id/leave', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const isMember = room.members.map(String).includes(req.userId.toString());
    if (!isMember) return res.status(400).json({ message: 'Not a member' });

    // For DMs: allow leaving — effectively hides the conversation
    if (!room.isGroup) {
      room.members = room.members.filter(m => m.toString() !== req.userId.toString());
      await room.save();
      return res.json({ message: 'Conversation removed' });
    }

    // For groups: admin cannot leave
    if (room.admin.toString() === req.userId.toString())
      return res.status(400).json({ message: 'Admin cannot leave — delete the room instead.' });

    room.members = room.members.filter(m => m.toString() !== req.userId.toString());
    await room.save();
    res.json({ message: 'Left room successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Kick member (admin only) ──────────────────────────
router.delete('/:id/members/:memberId', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (room.admin.toString() !== req.userId.toString())
      return res.status(403).json({ message: 'Only admin can remove members' });
    if (req.params.memberId === req.userId.toString())
      return res.status(400).json({ message: 'You cannot kick yourself' });

    room.members = room.members.filter(m => m.toString() !== req.params.memberId);
    await room.save();
    await room.populate('members', 'username avatar');
    res.json(room);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;

