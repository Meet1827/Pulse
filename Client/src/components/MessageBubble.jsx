import React, { useState } from 'react';
import EmojiReactions from './EmojiReactions';

export default function MessageBubble({
  message, isOwn, showAvatar, onDelete, onReact, onAvatarClick, currentUserId
}) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [hovered,     setHovered]     = useState(false);

  const formatTime = (d) =>
    new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const senderAvatar  = message.sender?.avatar;
  const senderInitial = message.sender?.username?.[0]?.toUpperCase() ?? '?';

  // Soft-deleted
  if (message.deleted) {
    return (
      <div className={`message-wrapper ${isOwn ? 'own' : ''}`}>
        {!isOwn && <div className={showAvatar ? 'msg-avatar placeholder' : 'msg-avatar-spacer'} />}
        <div className="message-bubble deleted">🚫 This message was deleted</div>
      </div>
    );
  }

  return (
    <div
      className={`message-wrapper ${isOwn ? 'own' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Avatar — clickable for sender profile */}
      {!isOwn && (
        showAvatar
          ? <div
              className="msg-avatar"
              onClick={onAvatarClick}
              title={`View ${message.sender?.username}'s profile`}
              style={{ cursor: 'pointer' }}
            >
              {senderAvatar
                ? <img src={senderAvatar} alt={message.sender?.username} className="msg-avatar-img" />
                : senderInitial
              }
            </div>
          : <div className="msg-avatar-spacer" />
      )}

      <div className="message-content">
        {/* Sender name — also clickable */}
        {!isOwn && showAvatar && (
          <span
            className="message-sender-name"
            onClick={onAvatarClick}
            style={{ cursor: 'pointer' }}
          >
            {message.sender?.username}
          </span>
        )}

        {/* Bubble */}
        <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
          {message.type === 'voice' ? (
            <div className="voice-message">
              <span className="voice-icon">🎤</span>
              <audio controls src={message.audioUrl} className="audio-player" />
            </div>
          ) : (
            <span className="message-text">{message.content}</span>
          )}
        </div>

        {/* Reactions */}
        <div className={`reactions-area ${isOwn ? 'own' : ''}`}>
          <EmojiReactions message={message} currentUserId={currentUserId} onReact={onReact} />
        </div>

        <span className={`message-time ${isOwn ? 'own' : ''}`}>
          {formatTime(message.createdAt)}
        </span>
      </div>

      {/* Unsend menu — own messages */}
      {isOwn && hovered && !showConfirm && (
        <div className="msg-actions">
          <button
            className="delete-msg-btn"
            onClick={() => setShowConfirm(true)}
            title="Unsend"
          >🗑️</button>
        </div>
      )}
      {isOwn && showConfirm && (
        <div className="msg-actions">
          <div className="confirm-delete">
            <span>Unsend?</span>
            <button className="confirm-yes" onClick={() => { onDelete(message._id); setShowConfirm(false); }}>Yes</button>
            <button className="confirm-no"  onClick={() => setShowConfirm(false)}>No</button>
          </div>
        </div>
      )}
    </div>
  );
}
