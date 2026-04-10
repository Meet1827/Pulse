import React, { useState, useEffect, useRef } from 'react';
import { useNavigate }    from 'react-router-dom';
import { useSocket }      from '../context/SocketContext';
import MessageBubble      from './MessageBubble';
import VoiceRecorder      from './VoiceRecorder';
import ShareLinkModal     from './ShareLinkModal';
import ChatSettings       from './ChatSettings';
import TypingIndicator    from './TypingIndicator';
import api   from '../utils/api';
import toast from 'react-hot-toast';

export default function ChatWindow({ room: initialRoom, currentUser, onRoomDeleted, onBack, onViewProfile }) {
  const { socket }     = useSocket();
  const navigate       = useNavigate();
  const [room,         setRoom]         = useState(initialRoom);
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState('');
  const [typingUsers,  setTypingUsers]  = useState([]);
  const [showShare,    setShowShare]    = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading,      setLoading]      = useState(true);
  const bottomRef   = useRef(null);
  const typingTimer = useRef(null);
  const isTyping    = useRef(false);
  const inputRef    = useRef(null);

  useEffect(() => { setRoom(initialRoom); }, [initialRoom]);

  const scrollBottom = () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => {
    setLoading(true); setMessages([]); setTypingUsers([]);
    api.get(`/messages/${room._id}`)
      .then(res => setMessages(res.data))
      .catch(() => toast.error('Failed to load messages'))
      .finally(() => setLoading(false));
  }, [room._id]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('join-room', room._id);

    const onNewMsg  = (msg) => {
      setMessages(prev => [...prev, msg]);
      setTypingUsers(prev => prev.filter(t => t.userId !== (msg.sender?._id ?? msg.sender)?.toString()));
    };
    const onTyping   = ({ userId, username }) => {
      if (userId === currentUser._id) return;
      setTypingUsers(prev => prev.find(t => t.userId === userId) ? prev : [...prev, { userId, username }]);
    };
    const onStopType = ({ userId })   => setTypingUsers(prev => prev.filter(t => t.userId !== userId));
    const onDeleted  = (msgId)        => setMessages(prev => prev.map(m => m._id === msgId ? { ...m, deleted: true } : m));
    const onReacted  = ({ messageId, reactions }) =>
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, reactions } : m));

    socket.on('new-message',     onNewMsg);
    socket.on('typing',          onTyping);
    socket.on('stop-typing',     onStopType);
    socket.on('message-deleted', onDeleted);
    socket.on('message-reacted', onReacted);

    return () => {
      socket.emit('leave-room', room._id);
      ['new-message','typing','stop-typing','message-deleted','message-reacted']
        .forEach(e => socket.off(e));
    };
  }, [socket, room._id, currentUser._id]);

  useEffect(() => { scrollBottom(); }, [messages, typingUsers]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!socket) return;
    if (!isTyping.current) {
      isTyping.current = true;
      socket.emit('typing', { roomId: room._id, username: currentUser.username });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      isTyping.current = false;
      socket.emit('stop-typing', { roomId: room._id });
    }, 2000);
  };

  const sendMessage = (e) => {
    e?.preventDefault();
    if (!input.trim() || !socket) return;
    socket.emit('send-message', { roomId: room._id, type: 'text', content: input.trim() });
    setInput('');
    clearTimeout(typingTimer.current);
    isTyping.current = false;
    socket.emit('stop-typing', { roomId: room._id });
    inputRef.current?.focus();
  };

  const sendVoice   = (audioUrl)    => socket?.emit('send-message', { roomId: room._id, type: 'voice', audioUrl, content: '' });
  const handleDelete= (msgId)       => socket?.emit('delete-message', { messageId: msgId, roomId: room._id });
  const handleReact = (msgId, emoji)=> socket?.emit('react-message',  { messageId: msgId, roomId: room._id, emoji });

  const otherMember     = !room.isGroup ? room.members?.find(m => (m._id ?? m).toString() !== currentUser._id?.toString()) : null;
  const roomDisplayName = room.isGroup ? room.name : (otherMember?.username || room.name);
  const roomAvatar      = otherMember?.avatar || null;

  return (
    <div className="chat-window">

      {/* ── Header ── */}
      <div className="chat-header">
        <div className="chat-header-info">
          <button className="chat-back-btn" onClick={onBack}>←</button>

          <div
            className="chat-avatar-btn"
            onClick={() => !room.isGroup && otherMember && onViewProfile(otherMember._id ?? otherMember)}
            style={{ cursor: !room.isGroup ? 'pointer' : 'default' }}
          >
            {roomAvatar
              ? <img src={roomAvatar} alt="" className="room-avatar-lg-img" />
              : <div className={`room-avatar-lg ${room.isGroup ? 'group' : 'dm'}`}>{roomDisplayName[0]?.toUpperCase()}</div>
            }
          </div>

          <div
            className="chat-title-block"
            onClick={() => !room.isGroup && otherMember && onViewProfile(otherMember._id ?? otherMember)}
            style={{ cursor: !room.isGroup ? 'pointer' : 'default' }}
          >
            <h2 className="chat-room-name">{roomDisplayName}</h2>
            <p className="chat-room-meta">
              {room.isGroup
                ? `${room.members?.length ?? 0} members${room.isPublic ? ' · 🌍 Public' : ' · 🔒 Private'}`
                : 'Tap to view profile'
              }
            </p>
          </div>
        </div>

        <div className="chat-header-actions">
          <button className="header-btn" onClick={() => setShowShare(true)}    title="Share link">🔗</button>
          {room.isGroup && (
            <button className="header-btn" onClick={() => setShowSettings(true)} title="Chat settings">⚙️</button>
          )}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="messages-area">
        {loading ? (
          <div className="messages-loading"><div className="spinner-large" /></div>
        ) : messages.length === 0 ? (
          <div className="messages-empty">
            <div className="empty-icon">💬</div>
            <p>No messages yet — say hello! 👋</p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const senderId = (msg.sender?._id ?? msg.sender)?.toString();
            const prevId   = (messages[i-1]?.sender?._id ?? messages[i-1]?.sender)?.toString();
            return (
              <MessageBubble
                key={msg._id}
                message={msg}
                isOwn={senderId === currentUser._id?.toString()}
                showAvatar={i === 0 || prevId !== senderId}
                onDelete={handleDelete}
                onReact={handleReact}
                onAvatarClick={() => {
                  const uid = msg.sender?._id ?? msg.sender;
                  if (uid?.toString() !== currentUser._id?.toString()) onViewProfile(uid);
                  else navigate('/profile');
                }}
                currentUserId={currentUser._id}
              />
            );
          })
        )}
        <TypingIndicator typingUsers={typingUsers} />
        <div ref={bottomRef} />
      </div>

      {/* ── Input ── */}
      <div className="message-input-area">
        <VoiceRecorder onVoiceSent={sendVoice} />
        <form onSubmit={sendMessage} className="message-form">
          <input
            ref={inputRef}
            className="message-input"
            placeholder={`Message ${roomDisplayName}…`}
            value={input}
            onChange={handleInputChange}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) sendMessage(e); }}
            autoComplete="off"
          />
          <button type="submit" className="send-btn" disabled={!input.trim()}>➤</button>
        </form>
      </div>

      {showShare    && <ShareLinkModal room={room} onClose={() => setShowShare(false)} />}
      {showSettings && (
        <ChatSettings
          room={room}
          currentUser={currentUser}
          onClose={() => setShowSettings(false)}
          onUpdated={(updated) => { setRoom(updated); setShowSettings(false); toast.success('Room updated!'); }}
          onLeft={() => { setShowSettings(false); onRoomDeleted(); }}
          onDeleted={() => { setShowSettings(false); onRoomDeleted(); }}
        />
      )}
    </div>
  );
}