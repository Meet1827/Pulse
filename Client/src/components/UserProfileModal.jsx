import React, { useState, useEffect } from 'react';
import api  from '../utils/api';
import toast from 'react-hot-toast';

export default function UserProfileModal({ userId, onClose, onStartDM }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.get(`/auth/user/${userId}`)
      .then(r => setUser(r.data))
      .catch(() => toast.error('Could not load profile'))
      .finally(() => setLoading(false));
  }, [userId]);

  const handleDM = async () => {
    setStarting(true);
    try {
      await onStartDM(userId);
      onClose();
    } catch { toast.error('Could not open chat'); }
    finally { setStarting(false); }
  };

  return (
    <div className="modal-overlay up-modal-overlay" onClick={onClose}>
      <div className="up-sheet" onClick={e => e.stopPropagation()}>
        <div className="up-drag-handle" />

        {loading ? (
          <div className="up-loading"><div className="spinner-large" /></div>
        ) : !user ? (
          <div className="up-loading"><p style={{ color: 'var(--text-3)' }}>User not found</p></div>
        ) : (
          <>
            {/* Avatar */}
            <div className="up-avatar-wrap">
              {user.avatar
                ? <img src={user.avatar} alt={user.username} className="up-avatar-img" />
                : <div className="up-avatar-initial">{user.username[0].toUpperCase()}</div>
              }
              <div className="up-online-dot" />
            </div>

            {/* Info */}
            <h2 className="up-name">{user.username}</h2>
            {user.bio && <p className="up-bio">{user.bio}</p>}
            {!user.bio && <p className="up-bio-empty">No bio yet</p>}

            {/* Actions */}
            <button className="up-dm-btn" onClick={handleDM} disabled={starting}>
              {starting ? <span className="btn-spinner" /> : <>💬 Send Message</>}
            </button>

            <button className="up-close-btn" onClick={onClose}>Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}
