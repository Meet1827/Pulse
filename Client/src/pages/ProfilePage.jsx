import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth }     from '../context/AuthContext';
import api   from '../utils/api';
import toast from 'react-hot-toast';

const STATUSES = [
  { key: 'online',    label: 'Online',    color: '#10b981', icon: '🟢' },
  { key: 'away',      label: 'Away',      color: '#f59e0b', icon: '🟡' },
  { key: 'busy',      label: 'Do Not Disturb', color: '#ef4444', icon: '🔴' },
  { key: 'invisible', label: 'Invisible', color: '#6b7280', icon: '⚪' }
];

export default function ProfilePage() {
  const { currentUser, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [tab,          setTab]          = useState('profile');
  const [username,     setUsername]     = useState(currentUser?.username || '');
  const [bio,          setBio]          = useState(currentUser?.bio || '');
  const [status,       setStatus]       = useState(currentUser?.status || 'online');
  const [allowDMs,     setAllowDMs]     = useState(currentUser?.allowDMs !== false);
  const [avatarPreview,setAvatarPreview] = useState(currentUser?.avatar || '');
  const [avatarFile,   setAvatarFile]   = useState(null);
  const [saving,       setSaving]       = useState(false);
  const [savingDMs,    setSavingDMs]    = useState(false);

  const [currentPwd,   setCurrentPwd]   = useState('');
  const [newPwd,       setNewPwd]       = useState('');
  const [confirmPwd,   setConfirmPwd]   = useState('');
  const [changingPwd,  setChangingPwd]  = useState(false);

  const fileRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = ev => setAvatarPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!username.trim()) return toast.error('Username cannot be empty');
    setSaving(true);
    try {
      let avatarUrl = currentUser.avatar;
      if (avatarFile) {
        const form = new FormData();
        form.append('avatar', avatarFile);
        const res = await api.post('/upload/avatar', form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        avatarUrl = res.data.avatarUrl;
      }
      await updateProfile({ username, bio, avatar: avatarUrl });

      // Update status separately if changed
      if (status !== currentUser.status) {
        await api.put('/auth/status', { status });
      }
      toast.success('Profile updated! ✅');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) return toast.error('Fill in all fields');
    if (newPwd !== confirmPwd) return toast.error('New passwords do not match');
    if (newPwd.length < 6)    return toast.error('Password must be at least 6 characters');

    setChangingPwd(true);
    try {
      await api.put('/auth/password', { currentPassword: currentPwd, newPassword: newPwd });
      toast.success('Password changed! 🔒');
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setChangingPwd(false); }
  };

  const initial     = (username || currentUser?.username || '?')[0].toUpperCase();
  const toggleAllowDMs = async (val) => {
    setAllowDMs(val);
    setSavingDMs(true);
    try {
      await api.put('/auth/allowdms', { allowDMs: val });
      toast.success(val ? 'Anyone can now DM you' : 'DMs from strangers disabled 🔒');
    } catch {
      setAllowDMs(!val); // revert on error
      toast.error('Failed to update setting');
    } finally { setSavingDMs(false); }
  };

  const joinedDate  = currentUser?.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
    : null;
  const currentStatus = STATUSES.find(s => s.key === status) || STATUSES[0];

  return (
    <div className="profile-page">
      <div className="profile-bg-orb orb-1" />
      <div className="profile-bg-orb orb-2" />

      <button className="profile-back-btn" onClick={() => navigate('/')}>
        ← Back to Chats
      </button>

      <div className="profile-card">

        {/* ── Avatar section ── */}
        <div className="profile-avatar-section">
          <div className="profile-avatar-wrap" onClick={() => fileRef.current?.click()}>
            {avatarPreview
              ? <img src={avatarPreview} alt="avatar" className="profile-avatar-img" />
              : <div className="profile-avatar-initial">{initial}</div>
            }
            <div className="profile-avatar-overlay">📷 Edit</div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />

          <div>
            <h2 className="profile-name">{currentUser?.username}</h2>
            <p className="profile-email">{currentUser?.email}</p>
            {joinedDate && <p className="profile-joined">📅 Joined {joinedDate}</p>}
            <div className="profile-status-badge" style={{ color: currentStatus.color }}>
              <span>{currentStatus.icon}</span> {currentStatus.label}
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="profile-tabs">
          {['profile','security','privacy'].map(t => (
            <button
              key={t}
              className={`profile-tab ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'profile' ? '👤 Profile' : t === 'security' ? '🔒 Security' : '🛡️ Privacy'}
            </button>
          ))}
        </div>

        {/* ── PROFILE TAB ── */}
        {tab === 'profile' && (
          <div className="profile-form">

            {/* Status selector */}
            <div className="form-group">
              <label>Status</label>
              <div className="status-grid">
                {STATUSES.map(s => (
                  <button
                    key={s.key}
                    className={`status-option ${status === s.key ? 'active' : ''}`}
                    onClick={() => setStatus(s.key)}
                    style={{ '--status-color': s.color }}
                  >
                    <span className="status-dot" style={{ background: s.color }} />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Username */}
            <div className="form-group">
              <label>Username</label>
              <input
                className="form-input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Your username"
                maxLength={30}
              />
            </div>

            {/* Bio */}
            <div className="form-group">
              <label>Bio</label>
              <textarea
                className="form-input"
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Tell people a bit about yourself…"
                rows={3}
                maxLength={200}
              />
              <span style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'right' }}>{bio.length}/200</span>
            </div>

            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="btn-spinner" /> : '💾 Save Changes'}
            </button>
          </div>
        )}

        {/* ── SECURITY TAB ── */}
        {tab === 'security' && (
          <div className="profile-form">
            <div className="security-info-card">
              <span style={{ fontSize: 28 }}>🔐</span>
              <div>
                <strong>Your account is secure</strong>
                <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>
                  Passwords are hashed with bcrypt — we never store them in plain text.
                </p>
              </div>
            </div>

            <div className="form-group">
              <label>Current Password</label>
              <input className="form-input" type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input className="form-input" type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="Min. 6 characters" />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input className="form-input" type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} placeholder="Repeat new password" />
            </div>

            <button className="btn-primary" onClick={handleChangePassword} disabled={changingPwd}>
              {changingPwd ? <span className="btn-spinner" /> : '🔑 Change Password'}
            </button>

            <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />

            <button
              className="btn-ghost"
              onClick={() => { logout(); navigate('/login'); }}
              style={{ color: 'var(--danger)', borderColor: 'rgba(239,68,68,.3)' }}
            >
              🚪 Sign Out of All Devices
            </button>
          </div>
        )}

        {/* ── PRIVACY TAB ── */}
        {tab === 'privacy' && (
          <div className="profile-form">

            <div className="privacy-hero">
              <span style={{ fontSize: 36 }}>🛡️</span>
              <h3 style={{ fontWeight: 800, marginTop: 8 }}>Privacy Settings</h3>
            </div>

            {/* ── Allow DMs toggle ── */}
            <div className="privacy-toggle-card">
              <div className="privacy-toggle-info">
                <strong>💬 Allow Direct Messages</strong>
                <p>
                  {allowDMs
                    ? 'Anyone can find you by username and send you a DM'
                    : 'You are hidden from user search — no one can DM you'}
                </p>
              </div>
              <div
                className={`toggle ${allowDMs ? 'on' : ''} ${savingDMs ? 'disabled' : ''}`}
                onClick={() => !savingDMs && toggleAllowDMs(!allowDMs)}
                title={allowDMs ? 'Disable DMs from strangers' : 'Allow DMs'}
              />
            </div>

            {!allowDMs && (
              <div className="privacy-warning">
                ⚠️ While DMs are disabled, your username won't appear in search results. People can still message you if they already have an existing DM with you.
              </div>
            )}

            <div className="privacy-rules">
              <div className="privacy-rule">
                <span className="privacy-rule-icon">🔒</span>
                <div>
                  <strong>Private groups are invite-only</strong>
                  <p>Private groups never appear in search. Only people with your share link can join.</p>
                </div>
              </div>
              <div className="privacy-rule">
                <span className="privacy-rule-icon">🌍</span>
                <div>
                  <strong>You control what's public</strong>
                  <p>Rooms only appear in discovery if you explicitly set them as Public.</p>
                </div>
              </div>
              <div className="privacy-rule">
                <span className="privacy-rule-icon">🔑</span>
                <div>
                  <strong>Password protection</strong>
                  <p>Add an extra layer of security to any group room with a password via Chat Settings.</p>
                </div>
              </div>
              <div className="privacy-rule">
                <span className="privacy-rule-icon">🗑️</span>
                <div>
                  <strong>Unsend messages</strong>
                  <p>Delete any of your messages at any time — removed for everyone instantly.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
