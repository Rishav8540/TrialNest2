// src/components/chat/SlotBookingPanel.js
import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { chatDB, notifsDB } from "../../db";
import toast from "react-hot-toast";

export default function SlotBookingPanel({ sellerId, sellerName, onClose, onBooked }) {
  const { currentUser } = useAuth();
  const [slots,   setSlots]   = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const all = chatDB.getSlots(sellerId);
    // Only show slots not yet booked
    setSlots(all.filter(s => !s.bookedBy));
  }, [sellerId]);

  async function bookSlot(slot) {
    if (!currentUser) return;
    setLoading(slot.id);
    try {
      chatDB.addBooking({
        slotId:      slot.id,
        sellerId,
        sellerName,
        buyerId:     currentUser.uid,
        buyerName:   currentUser.name,
        date:        slot.date,
        time:        slot.time,
        label:       slot.label || `${slot.date} at ${slot.time}`,
      });
      notifsDB.add({
        userId: sellerId,
        title:  `📅 Call Slot Booked`,
        body:   `${currentUser.name} booked a call with you on ${slot.date} at ${slot.time}`,
      });
      notifsDB.add({
        userId: currentUser.uid,
        title:  `📅 Slot Confirmed with ${sellerName}`,
        body:   `Your call is booked for ${slot.date} at ${slot.time}`,
      });
      toast.success("Slot booked! 🎉");
      onBooked(slot);
    } catch (err) {
      toast.error("Could not book slot.");
    } finally {
      setLoading(false);
    }
  }

  // Group slots by date
  const grouped = slots.reduce((acc, s) => {
    if (!acc[s.date]) acc[s.date] = [];
    acc[s.date].push(s);
    return acc;
  }, {});

  const dateKeys = Object.keys(grouped).sort();

  return (
    <div className="modal-overlay" onClick={e => e.target.className === "modal-overlay" && onClose()}>
      <div className="modal-box" style={{ maxWidth: 480 }}>
        <div style={{ background: "var(--ink)", borderRadius: "var(--r-lg) var(--r-lg) 0 0", padding: "1.5rem", position: "relative" }}>
          <div style={{ fontSize: "0.62rem", fontFamily: "var(--mono)", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", marginBottom: "0.5rem" }}>Available Times</div>
          <h2 style={{ color: "var(--paper)", fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.5rem" }}>Book a Call with<br />{sellerName}</h2>
          <p style={{ color: "rgba(250,249,246,0.55)", fontSize: "0.82rem", marginTop: "0.5rem" }}>Select a slot to talk live with the seller.</p>
          <button onClick={onClose} style={{ position: "absolute", top: "1rem", right: "1rem", background: "rgba(255,255,255,0.12)", border: "none", color: "#fff", width: 30, height: 30, borderRadius: "50%", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        <div style={{ padding: "1.4rem 1.5rem 1.8rem" }}>
          {slots.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "#aaa" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "0.8rem" }}>📅</div>
              <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#666", marginBottom: "0.4rem" }}>No slots available right now</h3>
              <p style={{ fontSize: "0.78rem", marginBottom: "1rem" }}>
                {sellerName} hasn't added call slots yet.<br />Leave a message and they'll reach out when back online.
              </p>
              <button className="btn btn-outline btn-sm" onClick={onClose}>← Go back to chat</button>
            </div>
          ) : (
            <>
              <p style={{ fontSize: "0.8rem", color: "#888", marginBottom: "1.2rem" }}>
                {slots.length} slot{slots.length !== 1 ? "s" : ""} available — choose one:
              </p>
              {dateKeys.map(date => (
                <div key={date} style={{ marginBottom: "1.2rem" }}>
                  <div style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "#aaa", marginBottom: "0.6rem" }}>
                    📅 {new Date(date + "T12:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                    {grouped[date].map(slot => (
                      <button
                        key={slot.id}
                        onClick={() => bookSlot(slot)}
                        disabled={!!loading}
                        style={{
                          border: "1.5px solid var(--border)",
                          borderRadius: "var(--r-sm)",
                          background: loading === slot.id ? "var(--ink)" : "#fff",
                          color: loading === slot.id ? "var(--paper)" : "var(--ink)",
                          padding: "0.5rem 1.1rem",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          transition: "all 0.15s",
                          fontFamily: "var(--sans)",
                        }}
                        onMouseOver={e => { if (loading !== slot.id) { e.currentTarget.style.borderColor = "var(--ink)"; e.currentTarget.style.background = "var(--cream)"; } }}
                        onMouseOut={e => { if (loading !== slot.id) { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "#fff"; } }}
                      >
                        {loading === slot.id ? (
                          <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
                        ) : "🕐"}
                        {slot.time}
                        {slot.label && <span style={{ fontWeight: 400, fontSize: "0.72rem", color: "#aaa" }}>· {slot.label}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: "#fffbf0", border: "1px solid #ffe066", borderRadius: "var(--r-sm)", fontSize: "0.75rem", color: "#856404" }}>
                ⚡ After booking, you'll get a notification. The seller will call you or message you at the chosen time.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
