import { useState } from "react";
import { askChatbot } from "../services/aiService.js";
import { useApp } from "../context/AppContext.jsx";

export default function Chatbot() {
  const { chatOpen, setChatOpen } = useApp();
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState([{ from: "bot", text: "Hi! Ask me about orders, promo codes, points or splitting the bill." }]);
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const q = text; setText(""); setMsgs((m) => [...m, { from: "me", text: q }]);
    try { const r = await askChatbot(q); setMsgs((m) => [...m, { from: "bot", text: r.reply }]); }
    catch (x) { setMsgs((m) => [...m, { from: "bot", text: x.message }]); }
  };
  return (
    <div className="chat" id="assistant">
      {chatOpen && <div className="chatbox">
        <div className="chatlog">{msgs.map((m, i) => <p key={i} className={m.from}>{m.text}</p>)}</div>
        <form onSubmit={send}><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a question" /></form>
      </div>}
      <button className="assistant-fab" onClick={() => setChatOpen(!chatOpen)} aria-expanded={chatOpen}>{chatOpen ? "Close" : "Help"}</button>
    </div>
  );
}