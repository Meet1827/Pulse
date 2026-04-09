const ROOMS = ["General", "Tech", "Random", "Gaming"];

export default function Sidebar({ currentRoom, onSwitch, onlineUsers, user, onLogout }) {
  return (
    <div className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-logo">💬</div>
        <h2>ChatApp</h2>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Rooms</div>
        {ROOMS.map((r) => (
          <button
            key={r}
            className={`room-item ${currentRoom === r ? "active" : ""}`}
            onClick={() => onSwitch(r)}
          >
            <span className="room-hash">#</span> {r}
          </button>
        ))}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Online — {onlineUsers.length}</div>
      </div>

      <div className="user-list">
        {onlineUsers.map((u) => (
          <div key={u.id || u.username} className="user-pill">
            <div className="user-avatar">{u.username?.[0]?.toUpperCase()}</div>
            <span className="user-name">{u.username}</span>
            <div className="green-dot" />
          </div>
        ))}
      </div>

      <button className="logout-btn" onClick={onLogout}>
        ← Sign out ({user.username})
      </button>
    </div>
  );
}