import { useState, useRef } from "react";

export default function MessageInput({ onSend, onTyping, room }) {
  const [text, setText]  = useState("");
  const timer            = useRef(null);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  const handleChange = (e) => {
    setText(e.target.value);
    onTyping();
    clearTimeout(timer.current);
  };

  return (
    <div className="input-wrap">
      <div className="input-inner">
        <input
          type="text"
          placeholder={`Message #${room}...`}
          value={text}
          onChange={handleChange}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          maxLength={500}
          autoFocus
        />
        <button className="send-btn" onClick={handleSend}>➤</button>
      </div>
    </div>
  );
}