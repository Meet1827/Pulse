import { useState, useEffect, useRef } from "react";
import supabase from "../supabase";
import Sidebar from "./Sidebar";
import MessageInput from "./MessageInput";

export default function ChatWindow({ user, onLogout }) {
  const [room,        setRoom]        = useState("General");
  const [messages,    setMessages]    = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUser,  setTypingUser]  = useState("");
  const [loading,     setLoading]     = useState(true);
  const channelRef  = useRef(null);
  const typingTimer = useRef(null);
  const bottomRef   = useRef(null);

  useEffect(() => {
    loadMessages(room);
    subscribeRoom(room);
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [room]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const loadMessages = async (r) => {
    setLoading(true);
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("room", r)
      .order("created_at", { ascending: true })
      .limit(60);
    setMessages(data || []);
    setLoading(false);
  };

  const subscribeRoom = (r) => {
    if (channelRef.current) supabase.removeChannel(channelRef.current);

    const ch = supabase
      .channel(`room-${r}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `room=eq.${r}` },
        (payload) => setMessages((prev) => [...prev, payload.new])
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.username !== user.username) {
          setTypingUser(payload.username);
          clearTimeout(typingTimer.current);
          typingTimer.current = setTimeout(() => setTypingUser(""), 2000);
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = ch.presenceState();
        const online = Object.values(state).flat();
        setOnlineUsers(online);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await ch.track({ id: user.id, username: user.username });
        }
      });

    channelRef.current = ch;
  };

  const sendMessage = async (content) => {
    await supabase.from("messages").insert({
      room,
      user_id:  user.id,
      username: user.username,
      content
    });
  };

  const sendTyping = () => {
    channelRef.current?.send({
      type: "broadcast", event: "typing",
      payload: { username: user.username }
    });
  };

  const fmt = (ts) =>
    new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="chat-layout">
      <Sidebar
        currentRoom={room}
        onSwitch={(r) => { setRoom(r); setMessages([]); }}
        onlineUsers={onlineUsers}
        user={user}
        onLogout={onLogout}
      />

      <div className="chat-main">
        <div className="chat-topbar">
          <div className="topbar-left">
            <h3># {room}</h3>
          </div>
          <span className="online-pill">● {onlineUsers.length} online</span>
        </div>

        <div className="messages-wrap">
          {loading && (
            <p style={{ color: "var(--muted)", textAlign: "center", marginTop: 24, fontSize: 13 }}>
              Loading messages...
            </p>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`msg-row ${msg.username === user.username ? "me" : "them"}`}
            >
              <div className="msg-info">
                <span className="msg-user">{msg.username}</span>
                <span className="msg-time">{fmt(msg.created_at)}</span>
              </div>
              <div className="msg-bubble">{msg.content}</div>
            </div>
          ))}

          {typingUser && (
            <div className="typing-indicator">
              <div className="dots"><span /><span /><span /></div>
              {typingUser} is typing...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <MessageInput onSend={sendMessage} onTyping={sendTyping} room={room} />
      </div>
    </div>
  );
}