// src/components/chat/SellerSlotManager.js
import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { chatDB } from "../../db";
import toast from "react-hot-toast";

const TIME_OPTIONS = [
  "9:00 AM","9:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM",
  "12:00 PM","12:30 PM","1:00 PM","1:30 PM","2:00 PM","2:30 PM",
  "3:00 PM","3:30 PM","4:00 PM","4:30 PM","5:00 PM","5:30 PM",
  "6:00 PM","6:30 PM","7:00 PM",
];

export default function SellerSlotManager() {
  const { currentUser } = useAuth();
  const [slots,   setSlots]   = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form,    setForm]    = useState({ date: "", time: "", label: "" });
  const today = new Date().toISOString().split("T")[0];

  function refresh() {
    if (!currentUser) return;
    setSlots(chatDB.getSlots(currentUser.uid));
    setBookings(chatDB.getBookingsBySeller(currentUser.uid));
  }

  useEffect(() => { refresh(); }, [currentUser]);

  function addSlot() {
    if (!form.date || !form.time) return toast.error("Pick a date and time.");
    chatDB.addSlot({ sellerId: currentUser.uid, date: form.date, time: form.time, label: form.label });
    toast.success("Slot added!");
    setForm({ date: "", time: "", label: "" });
    refresh();
  }

  function removeSlot(id) {
    chatDB.deleteSlot(id);
    toast.success("Slot removed.");
    refresh();
  }

  const upcomingBookings = bookings
    .filter(b => b.status === "confirmed")
    .sort((a, b) => new Date(a.date + "T" + a.time) - new Date(b.date + "T" + b.time));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", alignItems: "start" }}>
      {/* Add Slot */}
      <div>
        <h3 style={{ fontWeight: 800, fontSize: "1rem", marginBottom: "1rem" }}>➕ Add Available Slot</h3>
        <div className="card">
          <div className="form-group">
            <label className="form-label">Date</label>
            <input className="form-control" type="date" min={today} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Time</label>
            <select className="form-control" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))}>
              <option value="">— Select time —</option>
              {TIME_OPTIONS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Label (optional)</label>
            <input className="form-control" placeholder="e.g. Product demo, General query" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
          </div>
          <button className="btn btn-primary btn-full" onClick={addSlot}>Add Slot</button>
        </div>

        {/* Available slots list */}
        <h3 style={{ fontWeight: 800, fontSize: "1rem", margin: "1.5rem 0 0.8rem" }}>📅 Available Slots ({slots.filter(s => !s.bookedBy).length})</h3>
        {slots.length === 0 ? (
          <div style={{ color: "#aaa", fontSize: "0.82rem", padding: "1rem 0" }}>No slots added yet. Add one above!</div>
        ) : (
          slots.map(slot => (
            <div key={slot.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.7rem 0.9rem", background: slot.bookedBy ? "#d1e7dd" : "#fff", border: "1px solid var(--border)", borderRadius: "var(--r-sm)", marginBottom: "0.5rem" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.85rem" }}>
                  {new Date(slot.date + "T12:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} at {slot.time}
                </div>
                {slot.label && <div style={{ fontSize: "0.72rem", color: "#888" }}>{slot.label}</div>}
                {slot.bookedBy && <div style={{ fontSize: "0.7rem", color: "var(--green)", fontWeight: 600 }}>✅ Booked by {slot.bookedByName}</div>}
              </div>
              {!slot.bookedBy && (
                <button className="btn btn-ghost btn-sm" style={{ color: "var(--red)" }} onClick={() => removeSlot(slot.id)}>🗑️</button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Upcoming bookings */}
      <div>
        <h3 style={{ fontWeight: 800, fontSize: "1rem", marginBottom: "1rem" }}>📋 Booked Calls ({upcomingBookings.length})</h3>
        {upcomingBookings.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "2.5rem", color: "#aaa" }}>
            <div style={{ fontSize: "2rem", marginBottom: "0.6rem" }}>📅</div>
            <p style={{ fontSize: "0.82rem" }}>No calls booked yet. Buyers can book from the chat.</p>
          </div>
        ) : (
          upcomingBookings.map(b => (
            <div key={b.id} className="card" style={{ marginBottom: "0.8rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.8rem" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>📞 Call with {b.buyerName}</div>
                  <div style={{ fontSize: "0.78rem", color: "#aaa", fontFamily: "var(--mono)", marginTop: "0.25rem" }}>
                    📅 {new Date(b.date + "T12:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} &nbsp;·&nbsp; 🕐 {b.time}
                  </div>
                </div>
                <span style={{ background: "#d1e7dd", color: "#0a5235", padding: "0.25rem 0.6rem", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, whiteSpace: "nowrap" }}>✅ Confirmed</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
