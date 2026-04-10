import React, { useState, useEffect } from 'react';
import api  from '../utils/api';
import toast from 'react-hot-toast';

export default function DiscoverRooms({ onClose, onJoined, currentUser }) {
  const [rooms,    setRooms]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [query,    setQuery]    = useState('');
  const [pwModal,  setPwModal]  = useState(null);  // room needing password
  const [password, setPassword] = useState('');
  const [joining,  setJoining]  = useState(false);

  const fetchRooms = async (q = '') => {
    setLoading(true);
    try {
      const endpoint = q.trim()
        ? `/rooms/search?q=${encodeURIComponent(q)}`
        : '/rooms/public';
      const res = await api.get(endpoint);
      setRooms(res.data);
    } catch { toast.error('Failed to load rooms'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRooms(); }, []);

  const handleSearch = (val) => {
    setQuery(val);
    fetchRooms(val);
  };

  const isMember = (room) => {
    if (room.isMember !== undefined) return room.isMember;
    return room.members?.some(m => (m._id ?? m).toString() === currentUser._id?.toString());
  };

  const tryJoin = async (room, pwd = '') => {
    setJoining(true);
    try {
      const endpoint = room.shareToken
        ? `/rooms/join/${room.shareToken}`
        : `/rooms/join-by-id/${room._id}`;
      const res = await api.post(endpoint, { password: pwd });
      toast.success(`Joined "${room.name}"! ⚡`);
      setPwModal(null);
      onJoined(res.data);
    } catch (err) {
      const d = err.response?.data;
      if (d?.requiresPassword) {
        setPwModal(room);
        setPassword('');
      } else {
        toast.error(d?.message || 'Failed to join');
      }
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal discover-modal" onClick={e => e.stopPropagation()}>

        <div className="modal-header">
          <h3>🔭 Search & Discover Rooms</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Search box */}
        <div style={{ padding: '12px 24px 0' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: .5 }}>🔍</span>
            <input
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search rooms by name…"
              value={query}
              onChange={e => handleSearch(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        <div className="modal-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
              <div className="spinner-large" />
            </div>
          ) : rooms.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontSize: 32 }}>🌌</p>
              <p style={{ marginTop: 8 }}>{query ? 'No rooms found' : 'No public rooms yet'}</p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Create a public group to show up here
              </p>
            </div>
          ) : (
            <div className="discover-list">
              {rooms.map(room => (
                <div key={room._id} className="discover-item">
                  <div className="discover-room-avatar">{room.name[0].toUpperCase()}</div>
                  <div className="discover-room-info">
                    <span className="discover-room-name">
                      {room.name}
                      {room.requiresPassword && <span className="lock-badge"> 🔒</span>}
                    </span>
                    <span className="discover-room-meta">
                      {room.memberCount ?? room.members?.length ?? 0} members
                      {room.admin?.username ? ` · by ${room.admin.username}` : ''}
                      {room.isPublic ? ' · 🌍 Public' : ' · 🔐 Private'}
                    </span>
                  </div>
                  {isMember(room) ? (
                    <button className="btn-sm btn-ghost" disabled>✓ Joined</button>
                  ) : (
                    <button
                      className="btn-primary-sm"
                      onClick={() => room.requiresPassword ? setPwModal(room) : tryJoin(room)}
                    >
                      {room.requiresPassword ? '🔒 Join' : 'Join'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Password modal for private rooms */}
      {pwModal && (
        <div className="modal-overlay" style={{ zIndex: 200 }} onClick={() => setPwModal(null)}>
          <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔒 Enter Password</h3>
              <button className="modal-close" onClick={() => setPwModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-2)', marginBottom: 12 }}>
                <strong>{pwModal.name}</strong> is password protected.
              </p>
              <input
                className="form-input"
                type="password"
                placeholder="Room password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && tryJoin(pwModal, password)}
                autoFocus
              />
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => setPwModal(null)}>Cancel</button>
              <button className="btn-primary" onClick={() => tryJoin(pwModal, password)} disabled={joining}>
                {joining ? <span className="btn-spinner" /> : 'Join Room'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
