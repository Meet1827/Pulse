const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  isGroup:    { type: Boolean, default: false },
  isPublic:   { type: Boolean, default: false },
  password:   { type: String, default: null },   // bcrypt hash or null
  members:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admin:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  shareToken: { type: String, unique: true, sparse: true },
  avatar:     { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
