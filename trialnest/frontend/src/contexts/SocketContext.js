import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { currentUser } = useAuth();
  const socketRef       = useRef(null);
  const [connected,     setConnected]     = useState(false);
  const [onlineUsers,   setOnlineUsers]   = useState({});   // userId -> bool
  const [chatUnread,    setChatUnread]    = useState(0);

  // listeners registered by chat pages
  const listenersRef = useRef({
    onMessage:      null,
    onTyping:       null,
    onMessagesRead: null,
  });

  const registerListeners = useCallback((handlers) => {
    listenersRef.current = { ...listenersRef.current, ...handlers };
    return () => {
      listenersRef.current = { onMessage: null, onTyping: null, onMessagesRead: null };
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      return;
    }

    const token = localStorage.getItem('tn_token');
    if (!token) return;

    const socket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket error:', err.message);
      setConnected(false);
    });

    socket.on('user_online', ({ userId, online }) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: online }));
    });

    socket.on('new_message', (message) => {
      if (listenersRef.current.onMessage) {
        listenersRef.current.onMessage(message);
      }
    });

    socket.on('typing', (data) => {
      if (listenersRef.current.onTyping) {
        listenersRef.current.onTyping(data);
      }
    });

    socket.on('messages_read', (data) => {
      if (listenersRef.current.onMessagesRead) {
        listenersRef.current.onMessagesRead(data);
      }
    });

    socket.on('chat_notification', ({ senderName, productName, text }) => {
      setChatUnread(n => n + 1);
      toast(`💬 ${senderName}: ${text}`, {
        icon: '🗨️',
        duration: 4000,
        style: { cursor: 'pointer' },
      });
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentUser]);

  function joinConversation(conversationId) {
    socketRef.current?.emit('join_conversation', conversationId);
  }

  function leaveConversation(conversationId) {
    socketRef.current?.emit('leave_conversation', conversationId);
  }

  function sendMessage(data) {
    socketRef.current?.emit('send_message', data);
  }

  function sendTyping(conversationId, senderName, isTyping) {
    socketRef.current?.emit('typing', { conversationId, senderName, isTyping });
  }

  function markRead(conversationId, role) {
    socketRef.current?.emit('mark_read', { conversationId, role });
    setChatUnread(n => Math.max(0, n - 1));
  }

  function clearChatUnread() {
    setChatUnread(0);
  }

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      connected,
      onlineUsers,
      chatUnread,
      joinConversation,
      leaveConversation,
      sendMessage,
      sendTyping,
      markRead,
      clearChatUnread,
      registerListeners,
    }}>
      {children}
    </SocketContext.Provider>
  );
}
