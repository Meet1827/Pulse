import React, { useState } from 'react';
import { useNavigate }  from 'react-router-dom';
import CreateRoomModal  from './CreateRoomModal';
import DiscoverRooms    from './DiscoverRooms';
import { useTheme }     from '../utils/useTheme';
import api   from '../utils/api';
import toast from 'react-hot-toast';

export default function Sidebar({
  rooms, activeRoom, onSelectRoom, onRoomsUpdate, currentUser, onLogout
}) {
  const navigate = useNavigate();
  const { dark, toggle: toggleTheme } = useTheme();
  const [showCreate,   setShowCreate]   = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [search,       setSearch]       = useState('');
  const [userResults,  setUserResults]  = useState([]);
  const [deletingId,   setDeletingId]   = useState(null);

  const handleSearch = async (val) => {
    setSearch(val);
    if (!val.trim()) { setUserResults([]); return; }
    try {
      const res = await api.get(`/rooms/users/search?q=${encodeURIComponent(val)}`);
      setUserResults(res.data);
    } catch { setUserResults([]); }
  };

  const startDM = async (targetUser) => {
    try {
      const res = await api.post(`/rooms/dm/${targetUser._id}`);
      onSelectRoom(res.data);
      await onRoomsUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open chat');
    }
    setSearch(''); setUserResults([]);
  };

  // ─── Remove room from sidebar ─────────────────────────────
  const handleRemoveRoom = async (room, e) => {
    e.stopPropagation();
    const isAdmin  = (room.admin?._id ?? room.admin)?.toString() === currentUser._id?.toString();
    const isDM     = !room.isGroup;

    let confirmMsg;
    if (isDM)           confirmMsg = `Delete conversation with ${getRoomName(room)}? You can start a new one anytime.`;
    else if (isAdmin)   confirmMsg = `Delete group "${room.name}"? This removes it for ALL members.`;
    else                confirmMsg = `Leave "${room.name}"?`;

    if (!window.confirm(confirmMsg)) return;

    setDeletingId(room._id);
    try {
      if (isAdmin && !isDM) {
        await api.delete(`/rooms/${room._id}`);  // group admin → delete
        toast.success('Group deleted');
      } else {
        await api.post(`/rooms/${room._id}/leave`); // member or DM → leave/hide
        toast.success(isDM ? 'Conversation removed' : 'Left group');
      }
      // If the deleted room was open, go back to welcome
      if (activeRoom?._id === room._id) onSelectRoom(null);
      await onRoomsUpdate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove');
    } finally {
      setDeletingId(null);
    }
  };

  const getRoomName = (room) => {
    if (room.isGroup) return room.name;
    const other = room.members?.find(m => (m._id ?? m).toString() !== currentUser._id?.toString());
    return other?.username || room.name;
  };

  const getRoomOther = (room) => {
    if (room.isGroup) return null;
    return room.members?.find(m => (m._id ?? m).toString() !== currentUser._id?.toString());
  };

  const getInitial = (room) => getRoomName(room)?.[0]?.toUpperCase() || '?';

  const filteredRooms = rooms.filter(r =>
    getRoomName(r).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <aside className="sidebar">

        {/* ── Header ── */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="logo-icon-sm">⚡</span>
            <span className="logo-text-sm">Pulse</span>
          </div>
          <div className="sidebar-header-actions">
            <button className="icon-btn" onClick={() => setShowCreate(true)}   title="New group">✏️</button>
            <button className="icon-btn" onClick={() => setShowDiscover(true)} title="Discover rooms">🔭</button>
            <button className="icon-btn" onClick={toggleTheme} title={dark ? 'Light mode' : 'Dark mode'}>
              {dark ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        {/* ── Search ── */}
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Search users or chats…"
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
          {search && (
            <button className="search-clear" onClick={() => { setSearch(''); setUserResults([]); }}>✕</button>
          )}
        </div>

        {/* ── User search results ── */}
        {userResults.length > 0 && (
          <div className="search-results">
            <p className="search-section-label">People</p>
            {userResults.map(u => (
              <div key={u._id} className="search-result-item" onClick={() => startDM(u)}>
                {u.avatar
                  ? <img src={u.avatar} alt={u.username} className="avatar-sm-img" />
                  : <div className="avatar-sm">{u.username[0].toUpperCase()}</div>
                }
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="room-name">{u.username}</div>
                </div>
                <span className="result-hint">Chat →</span>
              </div>
            ))}
          </div>
        )}

        {/* ── Rooms list ── */}
        <div className="rooms-list">
          {filteredRooms.length === 0 && !search ? (
            <div className="rooms-empty">
              <span style={{ fontSize: 36, opacity: 0.3 }}>💬</span>
              <p style={{ fontWeight: 600 }}>No chats yet</p>
              <p>Search a username above to start chatting</p>
              <button
                className="start-chat-hint"
                onClick={() => setShowDiscover(true)}
              >🔭 Browse public rooms</button>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="rooms-empty">
              <span style={{ fontSize: 30, opacity: 0.3 }}>🔍</span>
              <p>No results for "{search}"</p>
            </div>
          ) : (
            filteredRooms.map(room => {
              const other = getRoomOther(room);
              const av    = other?.avatar || null;
              const isDeleting = deletingId === room._id;
              return (
                <div
                  key={room._id}
                  className={`room-item ${activeRoom?._id === room._id ? 'active' : ''} ${isDeleting ? 'removing' : ''}`}
                  onClick={() => onSelectRoom(room)}
                >
                  {av
                    ? <img src={av} alt="" className={`room-avatar-img ${room.isGroup ? 'group' : 'dm'}`} />
                    : <div className={`room-avatar ${room.isGroup ? 'group' : 'dm'}`}>{getInitial(room)}</div>
                  }
                  <div className="room-info">
                    <span className="room-name">{getRoomName(room)}</span>
                    <span className="room-type">
                      {room.isGroup ? (room.isPublic ? '🌍 Public' : '🔒 Private') : '💬 Direct'}
                    </span>
                  </div>

                  {/* ── Delete/leave button ── */}
                  <button
                    className="room-remove-btn"
                    onClick={e => handleRemoveRoom(room, e)}
                    disabled={isDeleting}
                    title={
                      !room.isGroup ? 'Delete conversation'
                        : (room.admin?._id ?? room.admin)?.toString() === currentUser._id?.toString()
                        ? 'Delete group'
                        : 'Leave group'
                    }
                  >
                    {isDeleting ? '…' : '🗑️'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* ── Footer (profile) ── */}
        <div className="sidebar-footer">
          <div className="user-avatar-wrap" onClick={() => navigate('/profile')}>
            {currentUser.avatar
              ? <img src={currentUser.avatar} alt="" className="user-avatar-img" />
              : <div className="user-avatar">{currentUser.username[0].toUpperCase()}</div>
            }
          </div>
          <div className="user-info" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
            <span className="user-name">{currentUser.username}</span>
            <span className="user-status">● Online</span>
          </div>
          <button className="icon-btn logout-btn" onClick={onLogout} title="Sign out">🚪</button>
        </div>
      </aside>

      {showCreate && (
        <CreateRoomModal
          currentUser={currentUser}
          onClose={() => setShowCreate(false)}
          onCreated={room => { onSelectRoom(room); onRoomsUpdate(); setShowCreate(false); }}
        />
      )}
      {showDiscover && (
        <DiscoverRooms
          currentUser={currentUser}
          onClose={() => setShowDiscover(false)}
          onJoined={room => { onSelectRoom(room); onRoomsUpdate(); setShowDiscover(false); }}
        />
      )}
    </>
  );
}