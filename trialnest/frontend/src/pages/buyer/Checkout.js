import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const PAY = [
  { key: 'upi',        icon: '📱', label: 'UPI / QR Code',     sub: 'Scan seller QR or pay via UPI ID' },
  { key: 'gpay',       icon: '💚', label: 'Google Pay',         sub: 'Pay to seller GPay number' },
  { key: 'phonepe',    icon: '💜', label: 'PhonePe',            sub: 'Pay to seller PhonePe number' },
  { key: 'netbanking', icon: '🏦', label: 'Net Banking / NEFT', sub: 'Transfer to seller bank account' },
  { key: 'cod',        icon: '💵', label: 'Cash on Delivery',   sub: 'Pay cash when product arrives' },
];

function SellerPaymentPanel({ sellerId, total }) {
  const [info, setInfo]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerId) { setLoading(false); return; }
    api.get(`/auth/seller/${sellerId}/payment`)
      .then(res => setInfo(res.data))
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }, [sellerId]);

  if (loading) return (
    <div className="card" style={{ marginBottom: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.8rem', color: '#aaa' }}>
      <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
      <span style={{ fontSize: '0.85rem' }}>Loading seller payment info…</span>
    </div>
  );

  const pi = info?.paymentInfo || {};
  const hasAny = pi.upiId || pi.qrCodeImage || pi.gpayNumber || pi.phonePeNum || pi.paytmNumber || pi.accountNo;

  if (!hasAny) return (
    <div className="card" style={{ marginBottom: '1.2rem', background: '#fff8e1', border: '1px solid #ffe082' }}>
      <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.4rem' }}>⚠️ Seller payment info not available</div>
      <p style={{ fontSize: '0.82rem', color: '#856404', lineHeight: 1.6, margin: 0 }}>
        The seller hasn't added UPI / bank details yet. Use <strong>Cash on Delivery</strong> or contact the seller directly before placing the order.
      </p>
    </div>
  );

  return (
    <div className="card" style={{ marginBottom: '1.2rem', background: '#fffbf0', border: '2px solid #ffe066' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ fontWeight: 800, fontSize: '1rem' }}>💳 Pay Directly to Seller</div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '0.7rem', color: '#888' }}>Seller: {info?.name}</div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {pi.qrCodeImage && (
          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            <img src={pi.qrCodeImage} alt="Seller QR Code" style={{ width: 150, height: 150, objectFit: 'contain', background: '#fff', padding: 8, borderRadius: 10, border: '1px solid var(--border)', display: 'block' }} />
            <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.4rem' }}>📷 Scan to Pay</div>
          </div>
        )}

        <div style={{ flex: 1, minWidth: 200, fontSize: '0.85rem', lineHeight: 2.3 }}>
          {pi.upiId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span>📱 <strong>UPI ID:</strong></span>
              <code style={{ background: '#fff', padding: '0.15rem 0.6rem', borderRadius: 5, border: '1px solid var(--border)', fontFamily: 'var(--mono)', fontSize: '0.82rem', userSelect: 'all' }}>{pi.upiId}</code>
              <button className="btn btn-outline btn-sm" style={{ fontSize: '0.7rem', padding: '0.2rem 0.55rem' }} onClick={() => { navigator.clipboard.writeText(pi.upiId); toast.success('UPI ID copied!'); }}>Copy</button>
            </div>
          )}
          {pi.gpayNumber  && <div>💚 <strong>Google Pay:</strong> <span style={{ fontFamily: 'var(--mono)' }}>{pi.gpayNumber}</span></div>}
          {pi.phonePeNum  && <div>💜 <strong>PhonePe:</strong> <span style={{ fontFamily: 'var(--mono)' }}>{pi.phonePeNum}</span></div>}
          {pi.paytmNumber && <div>🔵 <strong>Paytm:</strong> <span style={{ fontFamily: 'var(--mono)' }}>{pi.paytmNumber}</span></div>}
          {pi.accountNo   && <div>🏦 <strong>Account:</strong> <span style={{ fontFamily: 'var(--mono)' }}>{pi.accountNo}</span> · {pi.bankName}</div>}
          {pi.ifscCode    && <div>🔢 <strong>IFSC:</strong> <span style={{ fontFamily: 'var(--mono)' }}>{pi.ifscCode}</span></div>}
          {pi.accountName && <div>👤 <strong>Account Name:</strong> {pi.accountName}</div>}
        </div>
      </div>

      <div style={{ marginTop: '1rem', padding: '0.9rem 1.1rem', background: 'rgba(201,168,76,0.12)', borderRadius: 8, border: '1px solid rgba(201,168,76,0.3)', fontSize: '0.82rem', color: '#7a5c00', lineHeight: 1.65 }}>
        <strong>How to pay:</strong>
        <ol style={{ margin: '0.4rem 0 0 1.2rem', padding: 0 }}>
          <li>Pay <strong>₹{total.toLocaleString('en-IN')}</strong> to the seller using any method above</li>
          <li>Copy the <strong>Transaction ID / UTR number</strong> from your payment app</li>
          <li>Paste it below and click <em>Confirm Order</em></li>
        </ol>
      </div>
    </div>
  );
}

function StepBar({ step }) {
  const steps = ['Delivery Address', 'Payment', 'Confirmed'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem' }}>
      {steps.map((s, i) => {
        const n = i + 1;
        const done    = step > n;
        const current = step === n;
        return (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.82rem', background: done ? 'var(--green)' : current ? 'var(--ink)' : 'var(--cream)', color: (done || current) ? '#fff' : '#aaa', border: `2px solid ${done ? 'var(--green)' : current ? 'var(--ink)' : 'var(--border)'}`, transition: 'all 0.3s' }}>
                {done ? '✓' : n}
              </div>
              <span style={{ fontSize: '0.7rem', fontFamily: 'var(--mono)', color: current ? 'var(--ink)' : '#aaa', fontWeight: current ? 700 : 400, whiteSpace: 'nowrap' }}>{s}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 2, background: step > n ? 'var(--green)' : 'var(--border)', margin: '0 0.4rem', marginBottom: '1.4rem', transition: 'background 0.3s' }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function Checkout() {
  const { userProfile } = useAuth();
  const navigate        = useNavigate();
  const { state }       = useLocation();
  const items    = state?.items    || [];
  const subtotal = state?.subtotal || 0;
  const shipping = state?.shipping || 0;
  const total    = state?.total    || 0;

  const [step,       setStep]       = useState(1);
  const [payMethod,  setPayMethod]  = useState('');
  const [txnRef,     setTxnRef]     = useState('');
  const [processing, setProcessing] = useState(false);
  const [orderId,    setOrderId]    = useState('');
  const [addr, setAddr] = useState({ name: userProfile?.name || '', phone: '', street: '', city: 'Bhopal', state_: 'Madhya Pradesh', pin: '', landmark: '' });
  const setA = k => e => setAddr(a => ({ ...a, [k]: e.target.value }));

  const primarySellerId = items.find(i => i.sellerId)?.sellerId || null;

  function validateAddr() {
    if (!addr.name.trim())   { toast.error('Enter full name');   return false; }
    if (!addr.phone.trim())  { toast.error('Enter phone');       return false; }
    if (!addr.street.trim()) { toast.error('Enter address');     return false; }
    if (!addr.pin.trim())    { toast.error('Enter PIN code');    return false; }
    return true;
  }

  async function placeOrder() {
    if (!payMethod) { toast.error('Select a payment method'); return; }
    if (payMethod !== 'cod' && !txnRef.trim()) { toast.error('Enter transaction ID after paying the seller'); return; }
    setProcessing(true);
    await new Promise(r => setTimeout(r, 1400));
    try {
      const res = await api.post('/orders', {
        items,
        address: `${addr.name}, ${addr.street}, ${addr.city}, ${addr.state_} — ${addr.pin}${addr.landmark ? ' (Near ' + addr.landmark + ')' : ''}`,
        phone: addr.phone, paymentMethod: payMethod, transactionRef: txnRef,
        subtotal, shipping, total,
      });
      setOrderId(res.data.orderId);
      setStep(3);
    } catch { toast.error('Order failed. Please try again.'); }
    finally { setProcessing(false); }
  }

  if (!items.length && step !== 3) return (
    <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛒</div>
      <h2 style={{ fontFamily: 'var(--serif)', fontStyle: 'italic' }}>Your cart is empty</h2>
      <button className="btn btn-primary" style={{ marginTop: '1.5rem' }} onClick={() => navigate('/shop')}>Browse Products</button>
    </div>
  );

  if (step === 3) return (
    <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: 560 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>🎉</div>
        <h1 style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '2.2rem', marginBottom: '0.5rem' }}>Order Confirmed!</h1>
        <p style={{ color: '#888', fontSize: '0.88rem', marginBottom: '1.5rem' }}>Your order has been placed successfully.</p>
        <div className="card" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#888', fontSize: '0.82rem' }}>Order ID</span><span style={{ fontWeight: 800, color: 'var(--green)', fontFamily: 'var(--mono)' }}>{orderId}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#888', fontSize: '0.82rem' }}>Payment</span><span style={{ fontWeight: 600 }}>{PAY.find(m => m.key === payMethod)?.label}</span></div>
            {txnRef && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#888', fontSize: '0.82rem' }}>Txn Ref</span><span style={{ fontWeight: 600, fontFamily: 'var(--mono)', fontSize: '0.78rem' }}>{txnRef}</span></div>}
            <div style={{ height: 1, background: 'var(--border)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontWeight: 800 }}>Total Paid</span><span style={{ fontWeight: 900, color: 'var(--green)', fontSize: '1.1rem' }}>₹{total.toLocaleString('en-IN')}</span></div>
          </div>
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={() => navigate('/shop')}>Continue Shopping →</button>
        <button className="btn btn-outline btn-full" style={{ marginTop: '0.6rem' }} onClick={() => navigate('/my-orders')}>View My Orders</button>
      </div>
    </div>
  );

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem' }}>
      <h1 style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '2rem', marginBottom: '1.5rem' }}>Checkout</h1>
      <StepBar step={step} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: '2rem', alignItems: 'start' }}>
        <div>
          {step === 1 && (
            <div className="card">
              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '1.5rem' }}>📍 Delivery Address</div>
              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">Full Name</label><input className="form-control" value={addr.name} onChange={setA('name')} placeholder="Your Name" /></div>
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">Phone</label><input className="form-control" value={addr.phone} onChange={setA('phone')} placeholder="+91 98765 43210" /></div>
              </div>
              <div className="form-group"><label className="form-label">Street Address</label><input className="form-control" value={addr.street} onChange={setA('street')} placeholder="House/Flat, Street, Area" /></div>
              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">City</label><input className="form-control" value={addr.city} onChange={setA('city')} /></div>
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">State</label><input className="form-control" value={addr.state_} onChange={setA('state_')} /></div>
              </div>
              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">PIN Code</label><input className="form-control" value={addr.pin} onChange={setA('pin')} placeholder="462001" /></div>
                <div className="form-group" style={{ margin: 0 }}><label className="form-label">Landmark (optional)</label><input className="form-control" value={addr.landmark} onChange={setA('landmark')} placeholder="Near City Mall" /></div>
              </div>
              <button className="btn btn-primary btn-full btn-lg" onClick={() => { if (validateAddr()) setStep(2); }}>Continue to Payment →</button>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <SellerPaymentPanel sellerId={primarySellerId} total={total} />

              <div className="card">
                <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: '0.4rem' }}>Select Payment Method</div>
                <p style={{ fontSize: '0.8rem', color: '#888', marginBottom: '1.2rem' }}>Choose how you paid (or will pay) the seller.</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.2rem' }}>
                  {PAY.map(m => (
                    <div key={m.key} onClick={() => setPayMethod(m.key)} style={{ border: `2px solid ${payMethod === m.key ? 'var(--ink)' : 'var(--border)'}`, borderRadius: 'var(--r-sm)', padding: '0.9rem 1.1rem', cursor: 'pointer', background: payMethod === m.key ? 'var(--ink)' : '#fff', color: payMethod === m.key ? 'var(--paper)' : 'var(--ink)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontSize: '1.4rem' }}>{m.icon}</span>
                      <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{m.label}</div><div style={{ fontSize: '0.7rem', opacity: 0.65 }}>{m.sub}</div></div>
                      {payMethod === m.key && <span style={{ fontSize: '1.1rem' }}>✓</span>}
                    </div>
                  ))}
                </div>

                {payMethod && payMethod !== 'cod' && (
                  <div className="form-group">
                    <label className="form-label">Transaction ID / UTR Number *</label>
                    <input className="form-control" placeholder="e.g. 426831924502" value={txnRef} onChange={e => setTxnRef(e.target.value)} autoFocus />
                    <div className="form-hint">After paying the seller, copy the transaction reference from your payment app and paste it here.</div>
                  </div>
                )}
                {payMethod === 'cod' && (
                  <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 'var(--r-sm)', padding: '1rem', fontSize: '0.82rem', color: '#15803d', marginBottom: '1rem', lineHeight: 1.6 }}>
                    💵 You will pay <strong>₹{total.toLocaleString('en-IN')}</strong> in cash when the product is delivered.
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.7rem', marginTop: '0.5rem' }}>
                  <button className="btn btn-outline" onClick={() => setStep(1)}>← Back</button>
                  <button className="btn btn-green btn-lg" style={{ flex: 1 }} disabled={processing || !payMethod} onClick={placeOrder}>
                    {processing ? <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />Processing…</> : `Confirm Order — ₹${total.toLocaleString('en-IN')}`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card" style={{ position: 'sticky', top: 80 }}>
          <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: '1rem' }}>Order Summary</div>
          {items.map((i, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', padding: '0.45rem 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: '#555' }}>{i.productEmoji || '📦'} {i.productName} <span style={{ color: '#aaa' }}>×{i.qty}</span></span>
              <span style={{ fontWeight: 600, flexShrink: 0 }}>₹{Number(i.productPrice * i.qty).toLocaleString('en-IN')}</span>
            </div>
          ))}
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem' }}><span style={{ color: '#888' }}>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem' }}><span style={{ color: '#888' }}>Shipping</span><span style={{ color: shipping === 0 ? 'var(--green)' : 'var(--ink)', fontWeight: 600 }}>{shipping === 0 ? 'FREE' : '₹' + shipping}</span></div>
            <div style={{ height: 1, background: 'var(--border)', margin: '0.2rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem' }}><span>Total</span><span>₹{total.toLocaleString('en-IN')}</span></div>
          </div>
          {step === 2 && addr.street && (
            <div style={{ marginTop: '1.2rem', padding: '0.8rem', background: 'var(--cream)', borderRadius: 'var(--r-sm)', fontSize: '0.78rem', color: '#555', lineHeight: 1.65 }}>
              <div style={{ fontWeight: 700, marginBottom: '0.2rem', fontSize: '0.7rem', fontFamily: 'var(--mono)', textTransform: 'uppercase', color: '#aaa', letterSpacing: '0.08em' }}>Delivering to</div>
              {addr.name} · {addr.phone}<br />
              {addr.street}, {addr.city} — {addr.pin}
              {addr.landmark && <><br />Near {addr.landmark}</>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
