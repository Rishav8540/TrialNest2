import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import toast from 'react-hot-toast';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function timeLabel(dateStr) {
  const d    = new Date(dateStr);
  const now  = new Date();
  const diff = now - d;
  if (diff < 60000)    return 'just now';
  if (diff < 3600000)  return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function OnlineDot({ online }) {
  return (
    <span style={{
      display: 'inline-block', width: 9, height: 9, borderRadius: '50%',
      background: online ? '#22c55e' : '#d1d5db',
      border: '1.5px solid #fff', flexShrink: 0,
    }} />
  );
}

// ─── Slot booking slots ───────────────────────────────────────────────────────
const SLOTS = ['9:00 AM','10:30 AM','12:00 PM','1:30 PM','3:00 PM','4:30 PM','6:00 PM'];

// ─── Slot Booking Card (shown inline in chat) ─────────────────────────────────
function SlotBookingCard({ convo, buyerName, onBooked }) {
  const today = new Date().toISOString().split('T')[0];
  const [date,  setDate]  = useState('');
  const [slot,  setSlot]  = useState('');
  const [phone, setPhone] = useState('');
  const [note,  setNote]  = useState('');
  const [loading, setLoading] = useState(false);

  async function handleBook() {
    if (!date) return toast.error('Please pick a date');
    if (!slot) return toast.error('Please select a time slot');
    setLoading(true);
    try {
      await api.post('/chatbot/book-slot', {
        conversationId: convo.conversationId,
        sellerId:    convo.sellerId,
        sellerName:  convo.sellerName,
        productId:   convo.productId,
        productName: convo.productName,
        date, slot,
        note:        note.trim(),
        buyerPhone:  phone.trim(),
      });
      toast.success('📅 Callback slot booked! Seller will be notified.');
      onBooked({ date, slot });
    } catch {
      toast.error('Failed to book slot. Try again.');
    } finally { setLoading(false); }
  }

  return (
    <div style={{
      background: 'var(--cream)', border: '1.5px solid var(--border)',
      borderRadius: 14, padding: '1rem 1.1rem', maxWidth: 340,
      marginBottom: '0.5rem',
    }}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '1.1rem' }}>📅</span> Book a Callback Slot
      </div>
      <div style={{ fontSize: '0.78rem', color: '#888', marginBottom: '0.9rem', lineHeight: 1.6 }}>
        Pick a date & time — <strong>{convo.sellerName}</strong> will call/message you back!
      </div>

      {/* Date */}
      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#666', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Date</div>
        <input
          type="date" min={today}
          value={date} onChange={e => setDate(e.target.value)}
          style={{ width: '100%', padding: '6px 10px', border: '0.5px solid var(--border)', borderRadius: 8, fontSize: '0.82rem', background: '#fff', fontFamily: 'var(--sans)', color: 'var(--ink)' }}
        />
      </div>

      {/* Time Slots */}
      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#666', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Time Slot</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
          {SLOTS.map(s => (
            <button
              key={s} type="button"
              onClick={() => setSlot(s)}
              style={{
                padding: '5px 2px', fontSize: '0.68rem', borderRadius: 6, cursor: 'pointer',
                border: `1.5px solid ${slot === s ? 'var(--ink)' : 'var(--border)'}`,
                background: slot === s ? 'var(--ink)' : '#fff',
                color: slot === s ? '#fff' : 'var(--ink)',
                fontFamily: 'var(--sans)', transition: 'all 0.15s',
              }}
            >{s}</button>
          ))}
        </div>
      </div>

      {/* Phone */}
      <div style={{ marginBottom: '0.8rem' }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#666', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Your Phone (optional)</div>
        <input
          type="tel" placeholder="+91 98765 43210"
          value={phone} onChange={e => setPhone(e.target.value)}
          style={{ width: '100%', padding: '6px 10px', border: '0.5px solid var(--border)', borderRadius: 8, fontSize: '0.82rem', background: '#fff', fontFamily: 'var(--sans)', color: 'var(--ink)' }}
        />
      </div>

      {/* Note */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#666', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Note for seller (optional)</div>
        <textarea
          placeholder="e.g. I want to ask about warranty and delivery…"
          value={note} onChange={e => setNote(e.target.value)} rows={2}
          style={{ width: '100%', padding: '6px 10px', border: '0.5px solid var(--border)', borderRadius: 8, fontSize: '0.82rem', background: '#fff', fontFamily: 'var(--sans)', color: 'var(--ink)', resize: 'none' }}
        />
      </div>

      <button
        onClick={handleBook} disabled={loading}
        style={{
          width: '100%', padding: '8px', background: 'var(--ink)', color: '#fff',
          border: 'none', borderRadius: 8, fontSize: '0.82rem', fontWeight: 700,
          cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: '0.5rem', fontFamily: 'var(--sans)',
        }}
      >
        {loading
          ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Booking…</>
          : '📅 Confirm Callback Slot'}
      </button>
    </div>
  );
}

// ─── Bot Message (renders markdown-like bold) ─────────────────────────────────
function BotMessage({ text, showSlotBooking, convo, onSlotBooked }) {
  // Render **bold** markers
  function renderText(t) {
    const parts = t.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i}>{p.slice(2, -2)}</strong>
        : <span key={i}>{p}</span>
    );
  }
  const lines = text.split('\n');

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '0.5rem' }}>
      {/* Bot avatar */}
      <div style={{
        width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
        background: 'linear-gradient(135deg,#1a1a1d 0%,#2d6a4f 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.85rem', marginRight: '0.5rem', alignSelf: 'flex-end',
        border: '1.5px solid var(--border)',
      }}>🤖</div>
      <div style={{ maxWidth: '72%' }}>
        <div style={{ fontSize: '0.62rem', color: '#aaa', marginBottom: '0.15rem', paddingLeft: '0.2rem' }}>
          TrialNest Assistant
        </div>
        {showSlotBooking
          ? <SlotBookingCard convo={convo} onBooked={onSlotBooked} />
          : (
            <div style={{
              padding: '0.65rem 1rem',
              background: 'linear-gradient(135deg,#f0ede6 0%,#e8f5e0 100%)',
              border: '1px solid var(--border)', borderRadius: '16px 16px 16px 4px',
              fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--ink)',
            }}>
              {lines.map((line, i) => (
                <div key={i} style={{ marginBottom: line === '' ? '0.4rem' : 0 }}>
                  {renderText(line)}
                </div>
              ))}
            </div>
          )}
        <div style={{ fontSize: '0.62rem', color: '#bbb', marginTop: '0.2rem', paddingLeft: '0.2rem' }}>
          {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · AI Assistant
        </div>
      </div>
    </div>
  );
}

// ─── Offline Banner ───────────────────────────────────────────────────────────
function OfflineBanner({ sellerName, onBookSlot }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg,#fff8e1 0%,#f0fdf4 100%)',
      border: '1px solid #ffe066', borderRadius: 10,
      padding: '0.8rem 1rem', marginBottom: '0.8rem',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: '0.8rem', flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span style={{ fontSize: '1.1rem' }}>🔴</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{sellerName} is offline</div>
          <div style={{ fontSize: '0.72rem', color: '#856404' }}>
            🤖 AI Assistant is active — ask anything or book a callback!
          </div>
        </div>
      </div>
      <button
        onClick={onBookSlot}
        style={{
          padding: '5px 12px', background: 'var(--ink)', color: '#fff',
          border: 'none', borderRadius: 6, fontSize: '0.75rem',
          fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--sans)',
          whiteSpace: 'nowrap',
        }}
      >
        📅 Book Callback
      </button>
    </div>
  );
}

// ─── Conversation List Item ───────────────────────────────────────────────────
function ConvoItem({ convo, active, onClick, role, onlineUsers }) {
  const otherId   = role === 'buyer' ? convo.sellerId?.toString() : convo.buyerId?.toString();
  const otherName = role === 'buyer' ? convo.sellerName : convo.buyerName;
  const unread    = role === 'buyer' ? convo.unreadBuyer : convo.unreadSeller;
  const isOnline  = onlineUsers[otherId] || false;

  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: '0.8rem',
      padding: '0.9rem 1.1rem', cursor: 'pointer',
      background: active ? 'var(--cream)' : 'transparent',
      borderLeft: active ? '3px solid var(--ink)' : '3px solid transparent',
      borderBottom: '1px solid var(--border)', transition: 'background 0.15s',
    }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width: 42, height: 42, borderRadius: '50%',
          background: 'var(--ink)', color: 'var(--paper)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: '1rem',
        }}>{otherName?.[0]?.toUpperCase() || '?'}</div>
        <div style={{ position: 'absolute', bottom: 1, right: 1 }}>
          <OnlineDot online={isOnline} />
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {otherName}
          </div>
          {convo.lastMessageAt && (
            <div style={{ fontSize: '0.68rem', color: '#aaa', flexShrink: 0 }}>{timeLabel(convo.lastMessageAt)}</div>
          )}
        </div>
        <div style={{ fontSize: '0.72rem', color: 'var(--ink)', fontWeight: 600, marginBottom: '0.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {convo.productEmoji} {convo.productName}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: '0.72rem', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
            {convo.lastMessage || 'No messages yet'}
          </div>
          {unread > 0 && (
            <div style={{
              background: 'var(--ink)', color: '#fff', borderRadius: 999,
              fontSize: '0.65rem', fontWeight: 800, minWidth: 18, height: 18,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '0 5px', flexShrink: 0, marginLeft: '0.4rem',
            }}>{unread}</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Regular Message Bubble ───────────────────────────────────────────────────
function Bubble({ msg, isMine }) {
  return (
    <div style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: '0.5rem' }}>
      {!isMine && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'var(--cream)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.72rem', fontWeight: 800, marginRight: '0.5rem',
          flexShrink: 0, alignSelf: 'flex-end',
        }}>{msg.senderName?.[0]?.toUpperCase()}</div>
      )}
      <div style={{ maxWidth: '68%' }}>
        {!isMine && (
          <div style={{ fontSize: '0.65rem', color: '#aaa', marginBottom: '0.15rem', paddingLeft: '0.2rem' }}>
            {msg.senderName}
          </div>
        )}
        <div style={{
          padding: '0.6rem 0.9rem',
          background: isMine ? 'var(--ink)' : 'var(--cream)',
          color: isMine ? 'var(--paper)' : 'var(--ink)',
          borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
          fontSize: '0.88rem', lineHeight: 1.55,
          border: isMine ? 'none' : '1px solid var(--border)',
          wordBreak: 'break-word',
        }}>{msg.text}</div>
        <div style={{
          fontSize: '0.62rem', color: '#bbb', marginTop: '0.2rem',
          textAlign: isMine ? 'right' : 'left', paddingLeft: '0.2rem',
        }}>
          {timeLabel(msg.createdAt)}
          {isMine && <span style={{ marginLeft: '0.3rem' }}>{msg.read ? '✓✓' : '✓'}</span>}
        </div>
      </div>
    </div>
  );
}

// ─── Main Chat Page ───────────────────────────────────────────────────────────
export default function ChatPage() {
  const { currentUser, userProfile } = useAuth();
  const { joinConversation, leaveConversation, sendMessage, sendTyping, markRead, registerListeners, onlineUsers } = useSocket();
  const [searchParams] = useSearchParams();

  const [convos,        setConvos]        = useState([]);
  const [activeConvo,   setActiveConvo]   = useState(null);
  const [messages,      setMessages]      = useState([]);
  // Bot messages stored separately so they don't go to DB
  const [botMessages,   setBotMessages]   = useState([]);
  const [input,         setInput]         = useState('');
  const [typingUser,    setTypingUser]     = useState('');
  const [loadingMsgs,   setLoadingMsgs]   = useState(false);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [botLoading,    setBotLoading]    = useState(false);
  const [showSlotCard,  setShowSlotCard]  = useState(false);

  const bottomRef   = useRef();
  const inputRef    = useRef();
  const typingTimer = useRef();
  const role        = userProfile?.role;

  const refreshConvos = useCallback(async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConvos(res.data);
    } catch {}
    setLoadingConvos(false);
  }, []);

  useEffect(() => { refreshConvos(); }, [refreshConvos]);

  useEffect(() => {
    const convoId = searchParams.get('convo');
    if (convoId && convos.length > 0) {
      const found = convos.find(c => c.conversationId === convoId);
      if (found) openConversation(found);
    }
  }, [searchParams, convos]);

  useEffect(() => {
    const cleanup = registerListeners({
      onMessage: (message) => {
        if (message.conversationId === activeConvo?.conversationId) {
          setMessages(prev => {
            if (prev.find(m => m._id === message._id)) return prev;
            return [...prev, message];
          });
          markRead(message.conversationId, role);
        }
        refreshConvos();
      },
      onTyping: ({ senderName, isTyping }) => setTypingUser(isTyping ? senderName : ''),
      onMessagesRead: () => setMessages(prev => prev.map(m => ({ ...m, read: true }))),
    });
    return cleanup;
  }, [activeConvo, role, registerListeners, markRead, refreshConvos]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, botMessages, typingUser, botLoading, showSlotCard]);

  // Is the seller currently online?
  const isSellerOnline = activeConvo
    ? (onlineUsers[activeConvo.sellerId?.toString()] || false)
    : false;

  // Bot is active only for buyers when seller is offline
  const botActive = role === 'buyer' && activeConvo && !isSellerOnline;

  async function openConversation(convo) {
    if (activeConvo?.conversationId === convo.conversationId) return;
    if (activeConvo) leaveConversation(activeConvo.conversationId);

    setActiveConvo(convo);
    setMessages([]);
    setBotMessages([]);
    setShowSlotCard(false);
    setTypingUser('');
    setLoadingMsgs(true);

    joinConversation(convo.conversationId);

    try {
      const res = await api.get(`/chat/messages/${convo.conversationId}`);
      setMessages(res.data);
    } catch {}
    setLoadingMsgs(false);
    markRead(convo.conversationId, role);

    // If seller is offline, show a welcome bot message
    const sellerIsOnline = onlineUsers[convo.sellerId?.toString()] || false;
    if (role === 'buyer' && !sellerIsOnline) {
      setTimeout(() => {
        setBotMessages([{
          id: 'welcome',
          text: `Hello! 👋 I'm the **TrialNest Assistant**. **${convo.sellerName}** is currently offline 🔴\n\nI can answer questions about **${convo.productEmoji} ${convo.productName}** — price, stock, trial options, delivery, and more.\n\nOr I can help you **book a callback slot** so ${convo.sellerName} contacts you at a convenient time!\n\nWhat would you like to know? 😊`,
          showSlotBooking: false,
          isBot: true,
        }]);
      }, 600);
    }

    inputRef.current?.focus();
  }

  // Send a BOT query (buyer asks bot when seller offline)
  async function askBot(text) {
    if (!activeConvo) return;
    setBotLoading(true);
    try {
      const res = await api.post('/chatbot/reply', {
        message:        text,
        productId:      activeConvo.productId,
        sellerName:     activeConvo.sellerName,
        conversationId: activeConvo.conversationId,
      });
      const isSlot = res.data.showSlotBooking;
      setBotMessages(prev => [...prev, {
        id:              Date.now() + '_bot',
        text:            isSlot ? 'Sure! Fill in the details below to book a callback slot with the seller:' : res.data.reply,
        showSlotBooking: isSlot,
        isBot:           true,
      }]);
      if (isSlot) setShowSlotCard(true);
    } catch {
      setBotMessages(prev => [...prev, {
        id:   Date.now() + '_err',
        text: 'Sorry, I had trouble processing that. Please try again or leave a message for the seller!',
        isBot: true,
      }]);
    }
    setBotLoading(false);
  }

  function handleInputChange(e) {
    setInput(e.target.value);
    if (!activeConvo || !isSellerOnline) return;
    clearTimeout(typingTimer.current);
    sendTyping(activeConvo.conversationId, userProfile.name, true);
    typingTimer.current = setTimeout(() => {
      sendTyping(activeConvo.conversationId, userProfile.name, false);
    }, 1500);
  }

  function handleSend(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || !activeConvo) return;
    setInput('');

    // Add buyer's message to bot thread visually
    if (botActive) {
      setBotMessages(prev => [...prev, {
        id:    Date.now() + '_buyer',
        text,
        isBot: false,
        isMine: true,
        senderName: userProfile.name,
        createdAt: new Date(),
      }]);
      clearTimeout(typingTimer.current);
      // Ask the bot
      askBot(text);
      return;
    }

    // Normal socket message to seller
    sendMessage({
      conversationId: activeConvo.conversationId,
      text,
      senderName:   userProfile.name,
      senderRole:   role,
      buyerId:      activeConvo.buyerId,
      buyerName:    activeConvo.buyerName,
      sellerId:     activeConvo.sellerId,
      sellerName:   activeConvo.sellerName,
      productId:    activeConvo.productId,
      productName:  activeConvo.productName,
      productEmoji: activeConvo.productEmoji,
    });

    clearTimeout(typingTimer.current);
    sendTyping(activeConvo.conversationId, userProfile.name, false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  function handleSlotBooked(info) {
    setShowSlotCard(false);
    setBotMessages(prev => [...prev, {
      id:   Date.now() + '_slotdone',
      text: `✅ **Callback slot booked!**\n\n📅 **${info.date}** at **${info.slot}**\n\n${activeConvo.sellerName} has been notified and will reach out to you at the scheduled time. You'll also get a notification when they confirm!\n\nIs there anything else I can help you with? 😊`,
      isBot: true,
    }]);
  }

  const otherName     = activeConvo ? (role === 'buyer' ? activeConvo.sellerName : activeConvo.buyerName) : '';
  const otherId       = activeConvo ? (role === 'buyer' ? activeConvo.sellerId?.toString() : activeConvo.buyerId?.toString()) : '';
  const isOtherOnline = onlineUsers[otherId] || false;

  // Merge real messages + bot messages for display when bot is active
  const displayMessages = botActive
    ? [...messages, ...botMessages].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
    : messages;

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 62px)', overflow: 'hidden', background: 'var(--paper)' }}>

      {/* ── Sidebar ── */}
      <div style={{ width: 300, flexShrink: 0, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '1.2rem 1.1rem 0.8rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '1.3rem', fontWeight: 700 }}>Messages</div>
          <div style={{ fontSize: '0.72rem', color: '#aaa', marginTop: '0.15rem' }}>{convos.length} conversation{convos.length !== 1 ? 's' : ''}</div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loadingConvos ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}><div className="spinner" style={{ width: 24, height: 24, margin: '0 auto' }} /></div>
          ) : convos.length === 0 ? (
            <div style={{ padding: '2rem 1.5rem', textAlign: 'center', color: '#bbb' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>💬</div>
              <div style={{ fontSize: '0.82rem' }}>
                {role === 'buyer' ? 'Go to the Shop, click a product, and start a chat with the seller!' : 'Buyers will appear here when they message you.'}
              </div>
            </div>
          ) : convos.map(c => (
            <ConvoItem
              key={c.conversationId}
              convo={c}
              active={activeConvo?.conversationId === c.conversationId}
              onClick={() => openConversation(c)}
              role={role}
              onlineUsers={onlineUsers}
            />
          ))}
        </div>
      </div>

      {/* ── Chat Window ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!activeConvo ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#ccc' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>💬</div>
            <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '1.4rem', color: '#bbb' }}>Select a conversation</div>
            <div style={{ fontSize: '0.8rem', color: '#ccc', marginTop: '0.5rem' }}>
              {role === 'buyer' ? 'Or chat with a seller from the Shop page' : 'Buyer chats will appear on the left'}
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div style={{ padding: '0.9rem 1.4rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.9rem', background: 'var(--paper)' }}>
              <div style={{ position: 'relative' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--ink)', color: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem' }}>
                  {otherName?.[0]?.toUpperCase()}
                </div>
                <div style={{ position: 'absolute', bottom: 1, right: 1 }}><OnlineDot online={isOtherOnline} /></div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{otherName}</div>
                <div style={{ fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ color: isOtherOnline ? '#22c55e' : '#aaa' }}>
                    {isOtherOnline ? '● Online' : '○ Offline'}
                  </span>
                  <span style={{ color: '#ccc' }}>·</span>
                  <span style={{ color: '#888' }}>{activeConvo.productEmoji} {activeConvo.productName}</span>
                </div>
              </div>
              {/* Bot indicator */}
              {botActive && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                  background: 'linear-gradient(135deg,#f0ede6,#e8f5e0)',
                  border: '1px solid var(--border)', borderRadius: 999,
                  padding: '0.3rem 0.8rem', fontSize: '0.7rem', fontWeight: 700, color: '#2d6a4f',
                }}>
                  🤖 AI Active
                </div>
              )}
              <div style={{ fontSize: '0.72rem', color: '#aaa', fontFamily: 'var(--mono)', background: 'var(--cream)', padding: '0.3rem 0.7rem', borderRadius: 999, border: '1px solid var(--border)' }}>
                {role === 'buyer' ? '🏪 Seller' : '🛍️ Buyer'}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.2rem 1.4rem', display: 'flex', flexDirection: 'column' }}>

              {/* Offline banner for buyer */}
              {botActive && (
                <OfflineBanner
                  sellerName={activeConvo.sellerName}
                  onBookSlot={() => {
                    setBotMessages(prev => [...prev, {
                      id: Date.now() + '_slot',
                      text: `Sure! Fill in the details below to book a callback slot with **${activeConvo.sellerName}**:`,
                      showSlotBooking: true,
                      isBot: true,
                    }]);
                    setShowSlotCard(true);
                  }}
                />
              )}

              {loadingMsgs ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}><div className="spinner" style={{ width: 24, height: 24, margin: '0 auto' }} /></div>
              ) : displayMessages.length === 0 && !botActive ? (
                <div style={{ textAlign: 'center', color: '#ccc', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.7rem' }}>👋</div>
                  <div style={{ fontSize: '0.85rem' }}>Say hello to {otherName}!</div>
                  <div style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: '#ddd' }}>Ask about {activeConvo.productEmoji} {activeConvo.productName}</div>
                </div>
              ) : (
                <>
                  {displayMessages.map(msg => {
                    // Bot message
                    if (msg.isBot) {
                      return (
                        <BotMessage
                          key={msg.id}
                          text={msg.text}
                          showSlotBooking={msg.showSlotBooking}
                          convo={activeConvo}
                          onSlotBooked={handleSlotBooked}
                        />
                      );
                    }
                    // Buyer's own message in bot thread
                    if (msg.isMine) {
                      return (
                        <div key={msg.id} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                          <div style={{ maxWidth: '68%' }}>
                            <div style={{ padding: '0.6rem 0.9rem', background: 'var(--ink)', color: 'var(--paper)', borderRadius: '16px 16px 4px 16px', fontSize: '0.88rem', lineHeight: 1.55, wordBreak: 'break-word' }}>
                              {msg.text}
                            </div>
                            <div style={{ fontSize: '0.62rem', color: '#bbb', marginTop: '0.2rem', textAlign: 'right' }}>
                              {timeLabel(msg.createdAt)} · ✓
                            </div>
                          </div>
                        </div>
                      );
                    }
                    // Normal socket message
                    return (
                      <Bubble
                        key={msg._id}
                        msg={msg}
                        isMine={msg.senderId?.toString() === currentUser?._id?.toString()}
                      />
                    );
                  })}

                  {/* Bot loading dots */}
                  {botLoading && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#1a1a1d,#2d6a4f)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', border: '1.5px solid var(--border)' }}>🤖</div>
                      <div style={{ background: 'linear-gradient(135deg,#f0ede6,#e8f5e0)', border: '1px solid var(--border)', borderRadius: '16px 16px 16px 4px', padding: '0.6rem 1rem', display: 'flex', gap: 5, alignItems: 'center' }}>
                        {[0, 0.2, 0.4].map((d, i) => (
                          <span key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: '#2d6a4f', display: 'inline-block', animation: `typingBounce 1s ease-in-out ${d}s infinite` }} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Regular typing indicator */}
                  {typingUser && !botActive && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0', marginBottom: '0.3rem' }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 800 }}>
                        {typingUser[0]?.toUpperCase()}
                      </div>
                      <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: '16px 16px 16px 4px', padding: '0.5rem 0.9rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {[0, 0.2, 0.4].map((d, i) => (
                          <span key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: '#bbb', display: 'inline-block', animation: `typingBounce 1s ease-in-out ${d}s infinite` }} />
                        ))}
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </>
              )}
            </div>

            {/* Input */}
            <div style={{ padding: '0.9rem 1.2rem', borderTop: '1px solid var(--border)', background: 'var(--paper)' }}>
              {/* Bot hint */}
              {botActive && (
                <div style={{ fontSize: '0.7rem', color: '#888', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  🤖 <span>AI Assistant is active — ask product questions or type <strong>"book slot"</strong> to schedule a callback</span>
                </div>
              )}
              <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-end' }}>
                <textarea
                  ref={inputRef}
                  rows={1}
                  className="form-control"
                  placeholder={botActive ? `Ask about ${activeConvo.productName}… or type "book slot"` : `Message ${otherName}…`}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  style={{ flex: 1, resize: 'none', minHeight: 44, maxHeight: 120, lineHeight: 1.55, paddingTop: '0.65rem', paddingBottom: '0.65rem', overflow: 'auto' }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!input.trim() || botLoading}
                  style={{ height: 44, width: 44, padding: 0, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}
                >➤</button>
              </form>
              <div style={{ fontSize: '0.65rem', color: '#ccc', marginTop: '0.4rem' }}>
                Press Enter to send · Shift+Enter for new line
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes typingBounce {
          0%,60%,100% { transform: translateY(0); }
          30% { transform: translateY(-5px); }
        }
      `}</style>
    </div>
  );
}
