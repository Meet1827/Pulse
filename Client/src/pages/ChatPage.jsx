import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Sidebar          from '../components/Sidebar';
import ChatWindow       from '../components/ChatWindow';
import UserProfileModal from '../components/UserProfileModal';
import { useAuth }      from '../context/AuthContext';
import api   from '../utils/api';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { currentUser, logout } = useAuth();
  const [searchParams]  = useSearchParams();
  const [activeRoom,    setActiveRoom]    = useState(null);
  const [rooms,         setRooms]         = useState([]);
  const [mobileView,    setMobileView]    = useState('list');
  const [profileUserId, setProfileUserId] = useState(null);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await api.get('/rooms');
      setRooms(res.data);
      return res.data;
    } catch { return []; }
  }, []);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  // Auto-open room from URL param
  useEffect(() => {
    const roomId = searchParams.get('room');
    if (!roomId) return;
    const found = rooms.find(r => r._id === roomId);
    if (found) { setActiveRoom(found); setMobileView('chat'); return; }
    if (rooms.length > 0) {
      api.get(`/rooms/${roomId}`)
        .then(res => { setActiveRoom(res.data); setMobileView('chat'); })
        .catch(() => {});
    }
  }, [searchParams, rooms]);

  // ── ESC to close active chat ────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && activeRoom) {
        setActiveRoom(null);
        setMobileView('list');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeRoom]);

  const handleRoomSelect = (room) => {
    setActiveRoom(room);
    if (room) setMobileView('chat');
    else setMobileView('list');
  };

  const handleRoomDeleted = async () => {
    setActiveRoom(null);
    setMobileView('list');
    await fetchRooms();
  };

  const handleBackToList = () => {
    setMobileView('list');
  };

  const handleViewProfile = (userId) => {
    if (userId?.toString() === currentUser._id?.toString()) return;
    setProfileUserId(userId);
  };

  const handleStartDMFromProfile = async (userId) => {
    try {
      const res = await api.post(`/rooms/dm/${userId}`);
      setActiveRoom(res.data);
      setMobileView('chat');
      await fetchRooms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open chat');
    }
  };

  return (
    <div className={`chat-app mobile-${mobileView}`}>

      <Sidebar
        rooms={rooms}
        activeRoom={activeRoom}
        onSelectRoom={handleRoomSelect}
        onRoomsUpdate={fetchRooms}
        currentUser={currentUser}
        onLogout={logout}
      />

      <div className="chat-main">
        {activeRoom ? (
          <ChatWindow
            key={activeRoom._id}
            room={activeRoom}
            currentUser={currentUser}
            onRoomDeleted={handleRoomDeleted}
            onBack={handleBackToList}
            onViewProfile={handleViewProfile}
          />
        ) : (
          <WelcomeScreen />
        )}
      </div>

      {profileUserId && (
        <UserProfileModal
          userId={profileUserId}
          onClose={() => setProfileUserId(null)}
          onStartDM={handleStartDMFromProfile}
        />
      )}
    </div>
  );
}

// ── Beautiful welcome screen ────────────────────────────────
function WelcomeScreen() {
  const tips = [
    { icon: '💬', title: 'Direct Messages', desc: 'Search a username to start a private conversation' },
    { icon: '✏️', title: 'Create a Group', desc: 'Press ✏️ in the sidebar to create a group chat' },
    { icon: '🔭', title: 'Discover Rooms', desc: 'Browse public rooms and join the conversation' },
    { icon: '😊', title: 'Reactions', desc: 'Hover any message to react with an emoji' },
    { icon: '🗑️', title: 'Unsend Messages', desc: 'Hover your message to delete it for everyone' },
    { icon: '⚙️', title: 'Chat Settings', desc: 'Tap ⚙️ in a group to manage members & settings' },
  ];

  return (
    <div className="welcome-screen">
      {/* Glowing orbs */}
      <div className="welcome-orb orb-1" />
      <div className="welcome-orb orb-2" />

      {/* Logo */}
      <div className="welcome-logo">
        <span className="welcome-lightning">⚡</span>
        <h1 className="welcome-title">Pulse</h1>
      </div>

      <p className="welcome-subtitle">
        Your messages, your space — real-time and private.
      </p>

      {/* Tips grid */}
      <div className="welcome-tips-grid">
        {tips.map((tip, i) => (
          <div className="welcome-tip-card" key={i} style={{ animationDelay: `${i * 0.06}s` }}>
            <span className="tip-icon">{tip.icon}</span>
            <div>
              <strong>{tip.title}</strong>
              <p>{tip.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="welcome-esc-hint">
        💡 Press <kbd>Esc</kbd> at any time to close the active chat
      </p>
    </div>
  );
}
