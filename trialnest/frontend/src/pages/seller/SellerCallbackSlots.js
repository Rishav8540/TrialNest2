import React, { useState, useEffect } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';

export default function SellerCallbackSlots() {
  const [slots, setSlots] = useState([]);

  async function refresh() {
    const res = await api.get('/chatbot/slots/seller');
    setSlots(res.data);
  }
  useEffect(() => { refresh(); }, []);

  async function confirm(id) {
    await api.patch(`/chatbot/slots/${id}/confirm`);
    toast.success('✅ Slot confirmed! Buyer has been notified.');
    refresh();
  }

  const pending   = slots.filter(s => s.status === 'pending').length;
  const confirmed = slots.filter(s => s.status === 'confirmed').length;

  return (
    <div>
      <div className="dash-topbar">
        <div>
          <div className="dash-title">Callback Slots</div>
          <div className="dash-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
            <span>{slots.length} total</span>
            {pending   > 0 && <span className="badge badge-new">⏳ {pending} Pending</span>}
            {confirmed > 0 && <span className="badge badge-accepted">✅ {confirmed} Confirmed</span>}
          </div>
        </div>
      </div>

      <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 'var(--r)', padding: '1rem 1.5rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#15803d', lineHeight: 1.7 }}>
        <strong>💡 What are Callback Slots?</strong> When a buyer messages you while you're offline, the AI chatbot assists them. If they want to speak with you directly, they can book a callback slot. Confirm the slot below to notify them that you'll reach out!
      </div>

      {slots.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📅</div>
          <h3>No callback slots yet</h3>
          <p>When buyers book a slot via the AI chatbot, they'll appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {slots.map(slot => (
            <div key={slot._id} className="card" style={{
              borderLeft: `4px solid ${slot.status === 'confirmed' ? 'var(--green)' : slot.status === 'cancelled' ? 'var(--red)' : 'var(--gold)'}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.2rem' }}>
                    {slot.productName || 'Product'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#888' }}>
                    👤 {slot.buyerName}
                    {slot.buyerPhone && <span> · 📞 {slot.buyerPhone}</span>}
                  </div>
                </div>
                <span className={`badge ${slot.status === 'confirmed' ? 'badge-accepted' : slot.status === 'cancelled' ? 'badge-rejected' : 'badge-new'}`} style={{ fontSize: '0.72rem', padding: '0.3rem 0.8rem' }}>
                  {slot.status === 'confirmed' ? '✅ Confirmed' : slot.status === 'cancelled' ? '❌ Cancelled' : '⏳ Pending'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.82rem', marginBottom: '0.8rem', color: '#555' }}>
                <span>📅 <strong>{slot.date}</strong></span>
                <span>🕐 <strong>{slot.slot}</strong></span>
                <span>📦 {slot.productName}</span>
              </div>

              {slot.note && (
                <div style={{ background: 'var(--cream)', borderRadius: 8, padding: '0.7rem 1rem', fontSize: '0.8rem', color: '#555', marginBottom: '0.8rem', lineHeight: 1.6, fontStyle: 'italic' }}>
                  💬 "{slot.note}"
                </div>
              )}

              <div style={{ fontSize: '0.7rem', color: '#aaa', fontFamily: 'var(--mono)', marginBottom: slot.status === 'pending' ? '0.8rem' : 0 }}>
                Requested: {new Date(slot.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </div>

              {slot.status === 'pending' && (
                <button
                  className="btn btn-green btn-sm"
                  onClick={() => confirm(slot._id)}
                >
                  ✅ Confirm — I'll reach out at this time
                </button>
              )}

              {slot.status === 'confirmed' && (
                <div style={{ fontSize: '0.8rem', color: 'var(--green)', fontWeight: 600 }}>
                  ✅ You confirmed this slot. Reach out to {slot.buyerName} on {slot.date} at {slot.slot}!
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
