import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function ShareLinkModal({ room, onClose }) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/join/${room.shareToken}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error('Could not copy link');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>

        <div className="modal-header">
          <h3>🔗 Share Invite Link</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <p className="share-desc">
            Share this link to invite people to{' '}
            <strong>{room.name}</strong>
            {room.password ? ' 🔒 (password protected)' : ''}
          </p>

          <div className="share-link-box">
            <span className="share-link-text">{shareUrl}</span>
            <button
              className={`copy-btn ${copied ? 'copied' : ''}`}
              onClick={copyLink}
            >
              {copied ? '✓ Copied!' : 'Copy'}
            </button>
          </div>

          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {room.isPublic
              ? '🌍 This is a public room — anyone with the link can join.'
              : room.password
                ? '🔒 Recipients will need the password to join.'
                : '🔓 Recipients can join directly without a password.'}
          </p>
        </div>

        <div className="modal-footer">
          <button className="btn-primary" style={{ flex: 'none', width: 'auto', padding: '12px 32px' }} onClick={onClose}>
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
