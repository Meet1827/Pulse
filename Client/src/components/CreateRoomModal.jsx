import React, { useState } from 'react';
import api  from '../utils/api';
import toast from 'react-hot-toast';

export default function CreateRoomModal({ onClose, onCreated, currentUser }) {
  const [name,     setName]     = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [password, setPassword] = useState('');
  const [search,   setSearch]   = useState('');
  const [results,  setResults]  = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading,  setLoading]  = useState(false);

  const searchUsers = async (q) => {
    setSearch(q);
    if (!q.trim()) { setResults([]); return; }
    try {
      const res = await api.get(`/rooms/users/search?q=${encodeURIComponent(q)}`);
      setResults(res.data.filter(u => !selected.find(s => s._id === u._id)));
    } catch { setResults([]); }
  };

  const addMember = (user) => {
    setSelected(prev => [...prev, user]);
    setSearch('');
    setResults([]);
  };

  const removeMember = (id) =>
    setSelected(prev => prev.filter(m => m._id !== id));

  const handleCreate = async () => {
    if (!name.trim()) return toast.error('Please enter a group name');
    setLoading(true);
    try {
      const res = await api.post('/rooms/group', {
        name:      name.trim(),
        memberIds: selected.map(m => m._id),
        isPublic,
        password:  !isPublic && password ? password : undefined
      });
      toast.success(`"${name}" created! ⚡`);
      onCreated(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>

        <div className="modal-header">
          <h3>✏️ Create Group Chat</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label>Group Name</label>
            <input
              className="form-input"
              placeholder='e.g. "Weekend Plans"'
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Add Members</label>
            <input
              className="form-input"
              placeholder="Search by username…"
              value={search}
              onChange={e => searchUsers(e.target.value)}
            />
            {results.length > 0 && (
              <div className="dropdown-results">
                {results.map(u => (
                  <div key={u._id} className="dropdown-item" onClick={() => addMember(u)}>
                    <div className="avatar-sm">{u.username[0].toUpperCase()}</div>
                    <span>{u.username}</span>
                  </div>
                ))}
              </div>
            )}
            {selected.length > 0 && (
              <div className="selected-members">
                {selected.map(m => (
                  <div key={m._id} className="member-chip">
                    {m.username}
                    <button onClick={() => removeMember(m._id)}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Public toggle */}
          <div className="toggle-group">
            <div className="toggle-label">
              <span>🌍 Public Room</span>
              <p className="toggle-desc">Anyone can discover and join this room</p>
            </div>
            <div
              className={`toggle ${isPublic ? 'on' : ''}`}
              onClick={() => setIsPublic(v => !v)}
              role="switch"
              aria-checked={isPublic}
            />
          </div>

          {/* Password (private only) */}
          {!isPublic && (
            <div className="form-group">
              <label>🔒 Password (optional)</label>
              <input
                className="form-input"
                type="password"
                placeholder="Leave blank for no password"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={loading}>
            {loading ? <span className="btn-spinner" /> : 'Create Group'}
          </button>
        </div>

      </div>
    </div>
  );
}
