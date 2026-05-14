// src/pages/seller/SellerChat.js
import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { chatDB } from "../../db";
import SellerInbox from "../../components/chat/SellerInbox";
import SellerSlotManager from "../../components/chat/SellerSlotManager";

export default function SellerChat() {
  const { currentUser } = useAuth();
  const [tab, setTab]         = useState("inbox");
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    const online = chatDB.isSellerOnline(currentUser.uid);
    setIsOnline(online);
  }, [currentUser]);

  function toggleOnline() {
    const next = !isOnline;
    setIsOnline(next);
    chatDB.setSellerStatus(currentUser.uid, next);
    // Keep refreshing the heartbeat while online
    if (next) {
      const t = setInterval(() => chatDB.setSellerStatus(currentUser.uid, true), 60000);
      window._chatHeartbeat = t;
    } else {
      clearInterval(window._chatHeartbeat);
    }
  }

  return (
    <div style={{ padding: "2rem 2.5rem" }}>
      {/* Top bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.8rem" }}>
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.8rem", lineHeight: 1.1 }}>Chat & Availability</h1>
          <p style={{ color: "#888", fontSize: "0.8rem", marginTop: "0.3rem" }}>Manage buyer messages and your available call slots</p>
        </div>

        {/* Online toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", padding: "0.7rem 1.2rem", background: isOnline ? "#d1e7dd" : "#f8d7da", borderRadius: "var(--r)", border: `1px solid ${isOnline ? "#a3cfbb" : "#f1aeb5"}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: isOnline ? "var(--green)" : "var(--red)", flexShrink: 0 }} />
            <span style={{ fontWeight: 700, fontSize: "0.82rem", color: isOnline ? "var(--green)" : "var(--red)" }}>
              {isOnline ? "You're Online" : "You're Offline"}
            </span>
          </div>
          <button
            onClick={toggleOnline}
            style={{
              background: isOnline ? "var(--green)" : "var(--red)",
              color: "#fff", border: "none", borderRadius: "999px",
              padding: "0.28rem 0.85rem", fontWeight: 700, fontSize: "0.74rem",
              cursor: "pointer", fontFamily: "var(--sans)",
            }}
          >
            {isOnline ? "Go Offline" : "Go Online"}
          </button>
        </div>
      </div>

      {/* Info card when offline */}
      {!isOnline && (
        <div style={{ background: "#fffbf0", border: "1px solid #ffe066", borderRadius: "var(--r)", padding: "0.9rem 1.2rem", marginBottom: "1.5rem", fontSize: "0.82rem", color: "#856404" }}>
          🤖 <strong>Bot is active:</strong> When you're offline, our chatbot automatically replies to buyers, answers product/trial questions, and offers them to book call slots from your availability list.
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "1.2rem" }}>
        {[
          { key: "inbox", label: "💬 Inbox" },
          { key: "slots", label: "📅 Call Slots" },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`btn btn-sm ${tab === t.key ? "btn-primary" : "btn-outline"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "inbox" && <SellerInbox />}
      {tab === "slots" && <SellerSlotManager />}
    </div>
  );
}
