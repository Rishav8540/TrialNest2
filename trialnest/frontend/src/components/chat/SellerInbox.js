// src/components/chat/SellerInbox.js
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { chatDB, productsDB, notifsDB } from "../../db";
import "./chat.css";

function MsgText({ text }) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**")
          ? <strong key={i}>{p.slice(2, -2)}</strong>
          : p.split("\n").map((line, j) => (
              <React.Fragment key={`${i}-${j}`}>{line}{j < p.split("\n").length - 1 && <br />}</React.Fragment>
            ))
      )}
    </span>
  );
}

export default function SellerInbox() {
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState("");
  const [users, setUsers]                 = useState({});
  const bottomRef = useRef();
  const inputRef  = useRef();

  const refresh = useCallback(() => {
    if (!currentUser) return;
    const convs = chatDB.getAllConversations(currentUser.uid);
    setConversations(convs);

    // Build a name map from localStorage users
    try {
      const allUsers = JSON.parse(localStorage.getItem("tn_users") || "[]");
      const map = {};
      allUsers.forEach(u => { map[u.uid] = u.name; });
      setUsers(map);
    } catch {}

    if (selectedBuyer) {
      const msgs = chatDB.getMessages(selectedBuyer, currentUser.uid);
      setMessages(msgs);
      chatDB.markMessagesRead(selectedBuyer, currentUser.uid);
    }
  }, [currentUser, selectedBuyer]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function selectBuyer(buyerId) {
    setSelectedBuyer(buyerId);
    const msgs = chatDB.getMessages(buyerId, currentUser.uid);
    setMessages(msgs);
    chatDB.markMessagesRead(buyerId, currentUser.uid);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  function sendReply() {
    if (!input.trim() || !selectedBuyer) return;
    chatDB.addMessage({
      senderId:   currentUser.uid,
      senderName: currentUser.name,
      receiverId: selectedBuyer,
      text:       input.trim(),
      isBot:      false,
    });
    notifsDB.add({
      userId: selectedBuyer,
      title:  `💬 Reply from ${currentUser.name}`,
      body:   input.trim().slice(0, 80),
    });
    setInput("");
    refresh();
  }

  const totalUnread = conversations.reduce((s, c) => s + c.unread, 0);

  return (
    <div className="seller-inbox">
      {/* Sidebar */}
      <div className="inbox-sidebar">
        <div className="inbox-sidebar-hdr">
          <span style={{ fontWeight: 800, fontSize: "0.95rem" }}>Messages</span>
          {totalUnread > 0 && (
            <span style={{ background: "var(--red)", color: "#fff", borderRadius: "999px", fontSize: "0.65rem", padding: "0.1rem 0.5rem", fontWeight: 700 }}>{totalUnread}</span>
          )}
        </div>
        {conversations.length === 0 ? (
          <div style={{ padding: "2rem 1rem", textAlign: "center", color: "#aaa", fontSize: "0.78rem" }}>
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>💬</div>
            No messages yet
          </div>
        ) : (
          conversations.map(conv => (
            <button
              key={conv.buyerId}
              className={`inbox-conv-item ${selectedBuyer === conv.buyerId ? "selected" : ""}`}
              onClick={() => selectBuyer(conv.buyerId)}
            >
              <div className="inbox-conv-avatar">
                {(users[conv.buyerId] || "B")[0].toUpperCase()}
              </div>
              <div className="inbox-conv-info">
                <div className="inbox-conv-name">{users[conv.buyerId] || "Buyer"}</div>
                <div className="inbox-conv-last">
                  {conv.lastMsg?.isBot ? "🤖 " : ""}
                  {conv.lastMsg?.text?.slice(0, 35) || ""}
                  {conv.lastMsg?.text?.length > 35 ? "…" : ""}
                </div>
              </div>
              {conv.unread > 0 && (
                <span className="inbox-unread-badge">{conv.unread}</span>
              )}
            </button>
          ))
        )}
      </div>

      {/* Chat pane */}
      <div className="inbox-chat-pane">
        {!selectedBuyer ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, flexDirection: "column", gap: "0.8rem", color: "#aaa" }}>
            <div style={{ fontSize: "3rem" }}>💬</div>
            <p style={{ fontSize: "0.88rem" }}>Select a conversation to reply</p>
          </div>
        ) : (
          <>
            <div className="inbox-chat-hdr">
              <div className="chat-avatar" style={{ background: "var(--ink)", color: "var(--paper)", fontSize: "0.85rem", fontWeight: 700 }}>
                {(users[selectedBuyer] || "B")[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{users[selectedBuyer] || "Buyer"}</div>
                <div style={{ fontSize: "0.72rem", color: "#aaa" }}>Buyer</div>
              </div>
            </div>
            <div className="chat-messages" style={{ flex: 1 }}>
              {messages.map(msg => {
                const isMine = msg.senderId === currentUser.uid;
                return (
                  <div key={msg.id} className={`chat-bubble-row ${isMine ? "user" : "bot"}`}>
                    {!isMine && (
                      <div className="chat-avatar" style={{ background: "var(--cream)", color: "var(--ink)", fontSize: "0.8rem", fontWeight: 700 }}>
                        {msg.isBot ? "🤖" : (users[msg.senderId] || "B")[0].toUpperCase()}
                      </div>
                    )}
                    <div className={`chat-bubble ${isMine ? "user-bubble" : "bot-bubble"}`}>
                      {msg.isBot && <div style={{ fontSize: "0.65rem", color: "rgba(250,249,246,0.6)", marginBottom: "0.2rem", fontFamily: "var(--mono)" }}>🤖 Auto-replied by bot</div>}
                      <MsgText text={msg.text} />
                      <div className="bubble-time">
                        {new Date(msg.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            <div className="chat-input-row" style={{ borderTop: "1px solid var(--border)" }}>
              <input
                ref={inputRef}
                className="chat-input"
                placeholder={`Reply to ${users[selectedBuyer] || "buyer"}…`}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendReply()}
              />
              <button className="chat-send-btn" onClick={sendReply} disabled={!input.trim()}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
