import React, { useState } from 'react';
import api  from '../utils/api';
import toast from 'react-hot-toast';

export default function ChatSettings({ room, currentUser, onClose, onUpdated, onLeft, onDeleted }) {
  const isAdmin = (room.admin?._id ?? room.admin)?.toString() === currentUser._id?.toString();
  const [tab, setTab] = useState(isAdmin ? 'settings' : 'members');

  // Settings state
  const [name,           setName]           = useState(room.name);
  const [isPublic,       setIsPublic]       = useState(room.isPublic);
  const [newPassword,    setNewPassword]    = useState('');
  const [removePassword, setRemovePassword] = useState(false);
  const [hasPassword,    setHasPassword]    = useState(!!room.password);
  const [saving,         setSaving]         = useState(false);

  // Members state
  const [members,     setMembers]     = useState(room.members || []);
  const [kicking,     setKicking]     = useState(null);
  const [leaving,     setLeaving]     = useState(false);
  const [deleting,    setDeleting]    = useState(false);

  // Add member state
  const [addSearch,   setAddSearch]   = useState('');
  const [addResults,  setAddResults]  = useState([]);
  const [adding,      setAdding]      = useState(null);

  // ── Save settings ──────────────────────────────────────
  const handleSave = async () => {
    if (!name.trim()) return toast.error('Room name cannot be empty');
    setSaving(true);
    try {
      const payload = { name: name.trim(), isPublic };
      if (removePassword) payload.removePassword = true;
      else if (newPassword) payload.password = newPassword;
      const res = await api.put(`/rooms/${room._id}`, payload);
      toast.success('Settings saved ✅');
      onUpdated(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  // ── Search users to add ────────────────────────────────
  const searchAddable = async (q) => {
    setAddSearch(q);
    if (!q.trim()) { setAddResults([]); return; }
    try {
      // forGroup=true bypasses the allowDMs filter — any user can be added to a group
      const res = await api.get(`/rooms/users/search?q=${encodeURIComponent(q)}&forGroup=true`);
      const existingIds = members.map(m => (m._id ?? m).toString());
      setAddResults(res.data.filter(u => !existingIds.includes(u._id)));
    } catch { setAddResults([]); }
  };

  // ── Add member ─────────────────────────────────────────
  const handleAddMember = async (user) => {
    setAdding(user._id);
    try {
      const res = await api.post(`/rooms/${room._id}/members`, { userId: user._id });
      setMembers(res.data.members);
      setAddSearch('');
      setAddResults([]);
      toast.success(`${user.username} added to the group! 🎉`);
      onUpdated(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add');
    } finally { setAdding(null); }
  };

  // ── Kick member ────────────────────────────────────────
  const handleKick = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from this group?`)) return;
    setKicking(memberId);
    try {
      const res = await api.delete(`/rooms/${room._id}/members/${memberId}`);
      setMembers(res.data.members);
      toast.success(`${memberName} removed`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove');
    } finally { setKicking(null); }
  };

  // ── Leave ──────────────────────────────────────────────
  const handleLeave = async () => {
    if (!window.confirm('Leave this room?')) return;
    setLeaving(true);
    try {
      await api.post(`/rooms/${room._id}/leave`);
      toast.success('Left the room');
      onLeft();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave');
      setLeaving(false);
    }
  };

  // ── Delete ─────────────────────────────────────────────
  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete "${room.name}"? This erases all messages.`)) return;
    setDeleting(true);
    try {
      await api.delete(`/rooms/${room._id}`);
      toast.success('Room deleted');
      onDeleted();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
      setDeleting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal settings-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-header">
          <h3>⚙️ {room.name}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="settings-tabs">
          {isAdmin && (
            <button className={`settings-tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
              🔧 Settings
            </button>
          )}
          <button className={`settings-tab ${tab === 'members' ? 'active' : ''}`} onClick={() => setTab('members')}>
            👥 Members ({members.length})
          </button>
        </div>

        <div className="modal-body">

          {/* ── SETTINGS TAB ── */}
          {tab === 'settings' && isAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              <div className="form-group">
                <label>Room Name</label>
                <input className="form-input" value={name} onChange={e => setName(e.target.value)} maxLength={40} />
              </div>

              <div className="toggle-group">
                <div className="toggle-label">
                  <span>🌍 Public Room</span>
                  <p className="toggle-desc">
                    {isPublic
                      ? 'Appears in Discover — anyone can search and join'
                      : 'Not searchable — only joinable via invite link'}
                  </p>
                </div>
                <div className={`toggle ${isPublic ? 'on' : ''}`} onClick={() => setIsPublic(v => !v)} />
              </div>

              {!isPublic && (
                <div className="privacy-info-note">
                  🔒 This group is <strong>private</strong> — it will never appear in search results. Share the link to invite people.
                </div>
              )}

              <div className="form-group">
                <label>🔒 Password</label>
                {hasPassword && !removePassword ? (
                  <div className="password-status">
                    <span className="pw-set">Password is set ✓</span>
                    <button className="pw-remove-btn" onClick={() => { setRemovePassword(true); setHasPassword(false); }}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    className="form-input"
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder={removePassword ? 'Removed — save to confirm' : 'Set new password (optional)'}
                  />
                )}
              </div>

              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <span className="btn-spinner" /> : '💾 Save Changes'}
              </button>
            </div>
          )}

          {/* ── MEMBERS TAB ── */}
          {tab === 'members' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

              {/* Add member — admin only */}
              {isAdmin && (
                <div className="add-member-section">
                  <p className="add-member-label">➕ Add People</p>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      placeholder="Search username to add…"
                      value={addSearch}
                      onChange={e => searchAddable(e.target.value)}
                      autoComplete="off"
                    />
                    {addResults.length > 0 && (
                      <div className="dropdown-results add-member-dropdown">
                        {addResults.map(u => (
                          <div key={u._id} className="dropdown-item">
                            {u.avatar
                              ? <img src={u.avatar} alt={u.username} className="avatar-sm-img" />
                              : <div className="avatar-sm">{u.username[0].toUpperCase()}</div>
                            }
                            <span style={{ flex: 1 }}>{u.username}</span>
                            <button
                              className="btn-add-member"
                              onClick={() => handleAddMember(u)}
                              disabled={adding === u._id}
                            >
                              {adding === u._id ? '…' : '+ Add'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {addSearch.trim() && addResults.length === 0 && (
                      <p className="no-results-hint">No users found for "{addSearch}"</p>
                    )}
                  </div>
                </div>
              )}

              {/* Separator */}
              <div className="members-section-title">
                Current Members
              </div>

              {/* Member list */}
              {members.map(member => {
                const memberId     = member._id ?? member;
                const isSelf       = memberId?.toString() === currentUser._id?.toString();
                const isAdminMember= (room.admin?._id ?? room.admin)?.toString() === memberId?.toString();
                return (
                  <div key={memberId} className="member-row">
                    <div className="member-row-avatar">
                      {member.avatar
                        ? <img src={member.avatar} alt={member.username} className="mem-av-img" />
                        : <div className="mem-av">{member.username?.[0]?.toUpperCase() || '?'}</div>
                      }
                    </div>
                    <div className="member-row-info">
                      <span className="member-row-name">
                        {member.username}
                        {isSelf && <span className="you-badge"> (you)</span>}
                      </span>
                      {isAdminMember && <span className="admin-badge">👑 Admin</span>}
                    </div>
                    {isAdmin && !isSelf && !isAdminMember && (
                      <button
                        className="kick-btn"
                        onClick={() => handleKick(memberId, member.username)}
                        disabled={kicking === memberId}
                        title="Remove from group"
                      >
                        {kicking === memberId ? '…' : '✕'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="settings-footer">
          {!isAdmin && (
            <button className="btn-danger-outline" onClick={handleLeave} disabled={leaving}>
              {leaving ? <span className="btn-spinner" /> : '🚪 Leave Group'}
            </button>
          )}
          {isAdmin && (
            <button className="btn-danger-outline" onClick={handleDelete} disabled={deleting}>
              {deleting ? <span className="btn-spinner" /> : '🗑️ Delete Group'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
