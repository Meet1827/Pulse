import React, { useState, useRef } from 'react';

const EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🔥', '🎉', '👎'];

export default function EmojiReactions({ message, currentUserId, onReact }) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef(null);

  // Group reactions: { emoji → { count, reacted } }
  const grouped = {};
  (message.reactions || []).forEach(r => {
    const uid = r.userId?._id ?? r.userId;
    if (!grouped[r.emoji]) grouped[r.emoji] = { count: 0, reacted: false };
    grouped[r.emoji].count++;
    if (uid?.toString() === currentUserId?.toString()) grouped[r.emoji].reacted = true;
  });

  const hasReactions = Object.keys(grouped).length > 0;

  const handleReact = (emoji) => {
    onReact(message._id, emoji);
    setShowPicker(false);
  };

  return (
    <div className="reactions-wrapper">
      {/* Existing reaction chips */}
      {hasReactions && (
        <div className="reactions-bar">
          {Object.entries(grouped).map(([emoji, { count, reacted }]) => (
            <button
              key={emoji}
              className={`reaction-chip ${reacted ? 'reacted' : ''}`}
              onClick={() => handleReact(emoji)}
              title={reacted ? 'Click to remove' : 'Click to react'}
            >
              {emoji} <span className="reaction-count">{count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Add reaction button */}
      <div className="reaction-add-wrap" ref={pickerRef}>
        <button
          className="add-reaction-btn"
          onClick={() => setShowPicker(v => !v)}
          title="Add reaction"
        >
          {showPicker ? '✕' : '😊'}
        </button>

        {showPicker && (
          <div className="emoji-picker-popup">
            {EMOJIS.map(e => (
              <button key={e} className="emoji-option" onClick={() => handleReact(e)}>
                {e}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
