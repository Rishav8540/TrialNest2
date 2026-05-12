import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function timeLabel(dateStr) {
  const d    = new Date(dateStr);
  const now  = new Date();
  const diff = now - d;
  if (diff < 60000)      return 'just now';
  if (diff < 3600000)    return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000)   return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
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

// ─── Conversation List Item ───────────────────────────────────────────────────
function ConvoItem({ convo, active, onClick, role, onlineUsers }) {
  const otherId  = role === 'buyer' ? convo.sellerId?.toString() : convo.buyerId?.toString();
  const otherName= role === 'buyer' ? convo.sellerName : convo.buyerName;
  const unread   = role === 'buyer' ? convo.unreadBuyer : convo.unreadSeller;
  const isOnline = onlineUsers[otherId] || false;

  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.8rem',
        padding: '0.9rem 1.1rem', cursor: 'pointer',
        background: active ? 'var(--cream)' : 'transparent',
        borderLeft: active ? '3px solid var(--ink)' : '3px solid transparent',
        borderBottom: '1px solid var(--border)',
        transition: 'background 0.15s',
      }}
    >
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width: 42, height: 42, borderRadius: '50%',
          background: 'var(--ink)', color: 'var(--paper)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: '1rem',
        }}>
          {otherName?.[0]?.toUpperCase() || '?'}
        </div>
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
            <div style={{ fontSize: '0.68rem', color: '#aaa', flexShrink: 0 }}>
              {timeLabel(convo.lastMessageAt)}
            </div>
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
              background: 'var(--ink)', color: '#fff',
              borderRadius: 999, fontSize: '0.65rem', fontWeight: 800,
              minWidth: 18, height: 18, display: 'flex', alignItems: 'center',
              justifyContent: 'center', padding: '0 5px', flexShrink: 0, marginLeft: '0.4rem',
            }}>
              {unread}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function Bubble({ msg, isMine }) {
  return (
    <div style={{
      display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start',
      marginBottom: '0.5rem',
    }}>
      {!isMine && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'var(--cream)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.72rem', fontWeight: 800, marginRight: '0.5rem',
          flexShrink: 0, alignSelf: 'flex-end',
        }}>
          {msg.senderName?.[0]?.toUpperCase()}
        </div>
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
        }}>
          {msg.text}
        </div>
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

  const [convos,       setConvos]       = useState([]);
  const [activeConvo,  setActiveConvo]  = useState(null);
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState('');
  const [typingUser,   setTypingUser]   = useState('');
  const [loadingMsgs,  setLoadingMsgs]  = useState(false);
  const [loadingConvos,setLoadingConvos]= useState(true);

  const bottomRef  = useRef();
  const inputRef   = useRef();
  const typingTimer= useRef();
  const role       = userProfile?.role;

  // Fetch conversations list
  const refreshConvos = useCallback(async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConvos(res.data);
    } catch {}
    setLoadingConvos(false);
  }, []);

  useEffect(() => { refreshConvos(); }, [refreshConvos]);

  // Auto-open conversation if navigated from product page
  useEffect(() => {
    const convoId = searchParams.get('convo');
    if (convoId && convos.length > 0) {
      const found = convos.find(c => c.conversationId === convoId);
      if (found) openConversation(found);
    }
  }, [searchParams, convos]);

  // Register socket event listeners
  useEffect(() => {
    const cleanup = registerListeners({
      onMessage: (message) => {
        if (message.conversationId === activeConvo?.conversationId) {
          setMessages(prev => {
            if (prev.find(m => m._id === message._id)) return prev;
            return [...prev, message];
          });
          // Mark read immediately if we're in the conversation
          markRead(message.conversationId, role);
        }
        // Refresh conversation list to update lastMessage + unread
        refreshConvos();
      },
      onTyping: ({ senderName, isTyping }) => {
        setTypingUser(isTyping ? senderName : '');
      },
      onMessagesRead: () => {
        setMessages(prev => prev.map(m => ({ ...m, read: true })));
      },
    });
    return cleanup;
  }, [activeConvo, role, registerListeners, markRead, refreshConvos]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  async function openConversation(convo) {
    if (activeConvo?.conversationId === convo.conversationId) return;

    // Leave previous room
    if (activeConvo) leaveConversation(activeConvo.conversationId);

    setActiveConvo(convo);
    setMessages([]);
    setTypingUser('');
    setLoadingMsgs(true);

    // Join socket room
    joinConversation(convo.conversationId);

    // Load history
    try {
      const res = await api.get(`/chat/messages/${convo.conversationId}`);
      setMessages(res.data);
    } catch {}
    setLoadingMsgs(false);

    // Mark as read
    markRead(convo.conversationId, role);
    inputRef.current?.focus();
  }

  function handleInputChange(e) {
    setInput(e.target.value);
    if (!activeConvo) return;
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

    setInput('');
    clearTimeout(typingTimer.current);
    sendTyping(activeConvo.conversationId, userProfile.name, false);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const otherName = activeConvo
    ? (role === 'buyer' ? activeConvo.sellerName : activeConvo.buyerName)
    : '';
  const otherId = activeConvo
    ? (role === 'buyer' ? activeConvo.sellerId?.toString() : activeConvo.buyerId?.toString())
    : '';
  const isOtherOnline = onlineUsers[otherId] || false;

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 62px)', overflow: 'hidden', background: 'var(--paper)' }}>

      {/* ── Sidebar ── */}
      <div style={{
        width: 300, flexShrink: 0, borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <div style={{ padding: '1.2rem 1.1rem 0.8rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: '1.3rem', fontWeight: 700 }}>Messages</div>
          <div style={{ fontSize: '0.72rem', color: '#aaa', marginTop: '0.15rem' }}>
            {convos.length} conversation{convos.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loadingConvos ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <div className="spinner" style={{ width: 24, height: 24, margin: '0 auto' }} />
            </div>
          ) : convos.length === 0 ? (
            <div style={{ padding: '2rem 1.5rem', textAlign: 'center', color: '#bbb' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>💬</div>
              <div style={{ fontSize: '0.82rem' }}>
                {role === 'buyer'
                  ? 'Go to the Shop, click a product, and start a chat with the seller!'
                  : 'Buyers will appear here when they message you about a product.'}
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
            <div style={{
              padding: '0.9rem 1.4rem',
              borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: '0.9rem',
              background: 'var(--paper)',
            }}>
              <div style={{ position: 'relative' }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: 'var(--ink)', color: 'var(--paper)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, fontSize: '1rem',
                }}>
                  {otherName?.[0]?.toUpperCase()}
                </div>
                <div style={{ position: 'absolute', bottom: 1, right: 1 }}>
                  <OnlineDot online={isOtherOnline} />
                </div>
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
              <div style={{ fontSize: '0.72rem', color: '#aaa', fontFamily: 'var(--mono)', background: 'var(--cream)', padding: '0.3rem 0.7rem', borderRadius: 999, border: '1px solid var(--border)' }}>
                {role === 'buyer' ? '🏪 Seller' : '🛍️ Buyer'}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.2rem 1.4rem', display: 'flex', flexDirection: 'column' }}>
              {loadingMsgs ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <div className="spinner" style={{ width: 24, height: 24, margin: '0 auto' }} />
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#ccc', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.7rem' }}>👋</div>
                  <div style={{ fontSize: '0.85rem' }}>Say hello to {otherName}!</div>
                  <div style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: '#ddd' }}>Ask about {activeConvo.productEmoji} {activeConvo.productName}</div>
                </div>
              ) : (
                <>
                  {messages.map(msg => (
                    <Bubble
                      key={msg._id}
                      msg={msg}
                      isMine={msg.senderId?.toString() === currentUser?._id?.toString()}
                    />
                  ))}
                  {typingUser && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0', marginBottom: '0.3rem' }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 800 }}>
                        {typingUser[0]?.toUpperCase()}
                      </div>
                      <div style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: '16px 16px 16px 4px', padding: '0.5rem 0.9rem', display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {[0, 0.2, 0.4].map((d, i) => (
                          <span key={i} style={{
                            width: 7, height: 7, borderRadius: '50%',
                            background: '#bbb', display: 'inline-block',
                            animation: `typingBounce 1s ease-in-out ${d}s infinite`,
                          }} />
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
              <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-end' }}>
                <textarea
                  ref={inputRef}
                  rows={1}
                  className="form-control"
                  placeholder={`Message ${otherName}…`}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  style={{
                    flex: 1, resize: 'none', minHeight: 44, maxHeight: 120,
                    lineHeight: 1.55, paddingTop: '0.65rem', paddingBottom: '0.65rem',
                    overflow: 'auto',
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!input.trim()}
                  style={{ height: 44, width: 44, padding: 0, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}
                >
                  ➤
                </button>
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
