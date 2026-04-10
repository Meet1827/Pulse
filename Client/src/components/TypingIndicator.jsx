import React from 'react';

export default function TypingIndicator({ typingUsers }) {
  if (!typingUsers?.length) return null;

  const names = typingUsers.map(u => u.username);
  const label =
    names.length === 1 ? `${names[0]} is typing` :
    names.length === 2 ? `${names[0]} and ${names[1]} are typing` :
    `${names[0]} and ${names.length - 1} others are typing`;

  return (
    <div className="typing-indicator">
      <div className="typing-dots">
        <span /><span /><span />
      </div>
      <span className="typing-text">{label}…</span>
    </div>
  );
}
