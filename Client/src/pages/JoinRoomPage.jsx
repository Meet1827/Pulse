import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function JoinRoomPage() {
  const { token }   = useParams();
  const navigate    = useNavigate();
  const { currentUser, loading: authLoading } = useAuth();

  const [room,             setRoom]             = useState(null);
  const [password,         setPassword]         = useState('');
  const [pageLoading,      setPageLoading]      = useState(true);
  const [joining,          setJoining]          = useState(false);
  const [requiresPassword, setRequiresPassword] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) {
      navigate('/login', { state: { from: `/join/${token}` }, replace: true });
    }
  }, [authLoading, currentUser, token, navigate]);

  // Fetch room preview
  useEffect(() => {
    if (!currentUser) return;
    api.get(`/rooms/preview/${token}`)
      .then(res => {
        setRoom(res.data);
        setRequiresPassword(res.data.requiresPassword);
      })
      .catch(() => toast.error('Room not found or link is invalid'))
      .finally(() => setPageLoading(false));
  }, [token, currentUser]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await api.post(`/rooms/join/${token}`, { password });
      toast.success(`Joined ${room.name}! ⚡`);
      navigate(`/?room=${res.data._id}`, { replace: true });
    } catch (err) {
      const errData = err.response?.data;
      toast.error(errData?.message || 'Failed to join room');
      if (errData?.requiresPassword) setRequiresPassword(true);
    } finally {
      setJoining(false);
    }
  };

  if (authLoading || pageLoading) {
    return (
      <div className="auth-page">
        <div className="logo-pulse" style={{ fontSize: 48 }}>⚡</div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <p style={{ color: '#ef4444', marginBottom: 24, fontSize: 16 }}>
            🚫 This share link is invalid or has expired.
          </p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-bg-orb orb-1" />
      <div className="auth-bg-orb orb-2" />

      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="join-room-icon">{room.isGroup ? '👥' : '💬'}</div>
        <h2 className="join-room-title">{room.name}</h2>
        <p className="auth-subtitle">
          {room.isGroup ? 'Group chat' : 'Private chat'} &bull; {room.memberCount} member{room.memberCount !== 1 ? 's' : ''}
        </p>

        {requiresPassword && (
          <div className="form-group" style={{ marginTop: 24, textAlign: 'left' }}>
            <label>🔒 This room is password protected</label>
            <input
              type="password"
              placeholder="Enter room password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="form-input"
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              autoFocus
            />
          </div>
        )}

        <button
          className="btn-primary"
          onClick={handleJoin}
          disabled={joining}
          style={{ marginTop: requiresPassword ? 0 : 28 }}
        >
          {joining ? <span className="btn-spinner" /> : `Join ${room.name}`}
        </button>
        <button className="btn-ghost" onClick={() => navigate('/')}>
          Cancel
        </button>
      </div>
    </div>
  );
}
