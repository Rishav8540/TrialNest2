// src/components/chat/ChatWidget.js
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { chatDB, productsDB, notifsDB } from "../../db";
import { getBotResponse, BOT_ID, BOT_NAME } from "./chatbotEngine";
import SlotBookingPanel from "./SlotBookingPanel";
import "./chat.css";

// ── Markdown-lite renderer (bold + newlines only) ─────────────────────────────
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

// ── Individual message bubble ─────────────────────────────────────────────────
function Bubble({ msg, isBot }) {
  return (
    <div className={`chat-bubble-row ${isBot ? "bot" : "user"}`}>
      {isBot && (
        <div className="chat-avatar bot-avatar" title={BOT_NAME}>🤖</div>
      )}
      <div className={`chat-bubble ${isBot ? "bot-bubble" : "user-bubble"}`}>
        <MsgText text={msg.text} />
        <div className="bubble-time">
          {new Date(msg.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

// ── Typing indicator ──────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="chat-bubble-row bot">
      <div className="chat-avatar bot-avatar">🤖</div>
      <div className="chat-bubble bot-bubble typing-bubble">
        <span className="dot" /><span className="dot" /><span className="dot" />
      </div>
    </div>
  );
}

// ── Main ChatWidget ───────────────────────────────────────────────────────────
export default function ChatWidget({ sellerId, sellerName }) {
  const { currentUser } = useAuth();
  const [open,       setOpen]       = useState(false);
  const [messages,   setMessages]   = useState([]);
  const [input,      setInput]      = useState("");
  const [typing,     setTyping]     = useState(false);
  const [showSlots,  setShowSlots]  = useState(false);
  const [unread,     setUnread]     = useState(0);
  const [isOnline,   setIsOnline]   = useState(false);
  const bottomRef = useRef();
  const inputRef  = useRef();

  const isBuyer  = currentUser?.role === "buyer";
  const isSeller = currentUser?.uid === sellerId;

  const loadMessages = useCallback(() => {
    if (!currentUser) return;
    const uid = isSeller ? currentUser.uid : currentUser.uid;
    const partnerId = isSeller ? null : sellerId;
    if (!partnerId && !isSeller) return;
    const msgs = isSeller
      ? [] // sellers use SellerInbox
      : chatDB.getMessages(currentUser.uid, sellerId);
    setMessages(msgs);
    const u = isSeller ? 0 : chatDB.getUnreadCount(currentUser.uid, sellerId);
    if (!open) setUnread(u);
  }, [currentUser, sellerId, isSeller, open]);

  useEffect(() => {
    setIsOnline(chatDB.isSellerOnline(sellerId));
    loadMessages();
    const interval = setInterval(() => {
      setIsOnline(chatDB.isSellerOnline(sellerId));
      loadMessages();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadMessages, sellerId]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      if (currentUser && !isSeller) chatDB.markMessagesRead(currentUser.uid, sellerId);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, currentUser, sellerId, isSeller]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  // Send first bot greeting when chat opens with no messages
  useEffect(() => {
    if (open && messages.length === 0 && !isSeller && !isOnline) {
      setTimeout(() => sendBotMessage("greeting_init"), 400);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function sendBotMessage(type) {
    const products = productsDB.getBySeller(sellerId);
    const response = getBotResponse(
      type === "greeting_init" ? "hi" : type,
      { sellerName, products }
    );
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      const botMsg = {
        id: Date.now().toString(),
        senderId: BOT_ID,
        receiverId: currentUser?.uid,
        text: response.text,
        suggestions: response.suggestions || [],
        action: response.action,
        createdAt: new Date().toISOString(),
        isBot: true,
      };
      setMessages(prev => [...prev, botMsg]);
      if (response.action === "show_slots") {
        setTimeout(() => setShowSlots(true), 300);
      }
    }, 900 + Math.random() * 600);
  }

  function handleSend(textOverride) {
    const text = (textOverride || input).trim();
    if (!text || !currentUser) return;
    setInput("");

    // If seller is online — save as real message
    const userMsg = chatDB.addMessage({
      senderId:   currentUser.uid,
      senderName: currentUser.name,
      receiverId: sellerId,
      text,
      isBot: false,
    });
    setMessages(prev => [...prev, userMsg]);

    if (isOnline) {
      // Notify seller
      notifsDB.add({
        userId:    sellerId,
        title:     `💬 Message from ${currentUser.name}`,
        body:      text.length > 60 ? text.slice(0, 60) + "…" : text,
        chatFrom:  currentUser.uid,
      });
    } else {
      // Seller offline — chatbot replies
      const products = productsDB.getBySeller(sellerId);
      const response = getBotResponse(text, { sellerName, products });
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        const botMsg = {
          id: Date.now().toString() + "_bot",
          senderId: BOT_ID,
          receiverId: currentUser?.uid,
          text: response.text,
          suggestions: response.suggestions || [],
          action: response.action,
          createdAt: new Date().toISOString(),
          isBot: true,
        };
        setMessages(prev => [...prev, botMsg]);
        if (response.action === "show_slots") {
          setTimeout(() => setShowSlots(true), 400);
        }
      }, 800 + Math.random() * 700);
    }
  }

  function handleSuggestion(s) {
    // Strip emoji prefix for processing
    const clean = s.replace(/^[^\w]*/u, "").trim();
    if (/slot|book|call/i.test(clean)) {
      handleSend(s);
      return;
    }
    handleSend(s);
  }

  if (!currentUser || isSeller) return null; // sellers have their own inbox

  const lastMsg = messages[messages.length - 1];

  return (
    <>
      {/* Floating bubble */}
      <button
        className={`chat-fab ${open ? "chat-fab-open" : ""}`}
        onClick={() => setOpen(o => !o)}
        title={`Chat with ${sellerName}`}
        aria-label="Open chat"
      >
        {open ? "✕" : "💬"}
        {unread > 0 && !open && <span className="chat-fab-badge">{unread}</span>}
      </button>

      {/* Panel */}
      {open && (
        <div className="chat-panel">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-avatar">
              {sellerName?.[0]?.toUpperCase() || "S"}
            </div>
            <div className="chat-header-info">
              <div className="chat-header-name">{sellerName}</div>
              <div className={`chat-header-status ${isOnline ? "online" : "offline"}`}>
                <span className="status-dot" />
                {isOnline ? "Online" : "Offline — Bot is assisting"}
              </div>
            </div>
            <button className="chat-header-close" onClick={() => setOpen(false)}>✕</button>
          </div>

          {/* Offline banner */}
          {!isOnline && (
            <div className="chat-offline-banner">
              🤖 <strong>{sellerName}</strong> is offline. Our assistant will reply instantly &amp; help you book a call slot!
            </div>
          )}

          {/* Messages */}
          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-empty">
                <span style={{ fontSize: "2.5rem" }}>💬</span>
                <p>Start the conversation!</p>
              </div>
            )}
            {messages.map(msg => (
              <Bubble
                key={msg.id}
                msg={msg}
                isBot={msg.senderId === BOT_ID || msg.isBot}
              />
            ))}
            {typing && <TypingIndicator />}
            {/* Suggestion chips from last bot message */}
            {lastMsg?.isBot && lastMsg.suggestions?.length > 0 && !typing && (
              <div className="chat-suggestions">
                {lastMsg.suggestions.map((s, i) => (
                  <button key={i} className="chat-chip" onClick={() => handleSuggestion(s)}>{s}</button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="chat-input-row">
            <input
              ref={inputRef}
              className="chat-input"
              placeholder={isOnline ? `Message ${sellerName}…` : "Ask the assistant…"}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
            />
            <button className="chat-send-btn" onClick={() => handleSend()} disabled={!input.trim()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>

          {/* Book slot shortcut */}
          {!isOnline && (
            <div className="chat-slot-shortcut">
              <button className="btn btn-gold btn-sm btn-full" onClick={() => setShowSlots(true)}>
                📅 Book a call slot with {sellerName}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Slot booking modal */}
      {showSlots && (
        <SlotBookingPanel
          sellerId={sellerId}
          sellerName={sellerName}
          onClose={() => setShowSlots(false)}
          onBooked={(slot) => {
            setShowSlots(false);
            const confirmMsg = {
              id: Date.now().toString() + "_confirm",
              senderId: BOT_ID,
              receiverId: currentUser?.uid,
              text: `✅ **Slot booked!**\n\nYou've successfully booked a call with **${sellerName}** on **${slot.date}** at **${slot.time}**.\n\nYou'll receive a notification reminder. See you then! 🎉`,
              suggestions: ["📦 See products", "🧪 How trials work"],
              createdAt: new Date().toISOString(),
              isBot: true,
            };
            setMessages(prev => [...prev, confirmMsg]);
          }}
        />
      )}
    </>
  );
}
