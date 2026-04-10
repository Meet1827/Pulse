const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  roomId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  sender:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:     { type: String, enum: ['text', 'voice'], default: 'text' },
  content:  { type: String, default: '' },
  audioUrl: { type: String, default: '' },
  deleted:  { type: Boolean, default: false },
  reactions: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emoji:  { type: String, required: true }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
