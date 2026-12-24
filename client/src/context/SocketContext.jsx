import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import api from '../services/api';
import { SOCKET_URL } from '../services/config';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineCount, setOnlineCount] = useState(42);
  const [hostUnreadCount, setHostUnreadCount] = useState(0);
  const { user } = useAuth();
  const userRef = useRef(user);

  const isModel = Boolean(
    user && (user.role === 'model' || user.role === 'admin' || user.role === 'host')
  );
  const userId = user?.id || user?._id || '';

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    newSocket.on('connect', () => {
      console.log('[Socket.IO Connected]', newSocket.id);
      if (
        userRef.current &&
        (userRef.current.role === 'model' ||
          userRef.current.role === 'admin' ||
          userRef.current.role === 'host')
      ) {
        newSocket.emit('private-chat:host-subscribe', { user: userRef.current });
      }
    });

    newSocket.on('chat:user-count', ({ count }) => {
      setOnlineCount(count);
    });

    newSocket.on('private-chat:conversations', ({ conversations }) => {
      const total = (conversations || []).reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setHostUnreadCount(total);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Subscribe host globally so unread badge stays live on every page
  useEffect(() => {
    if (!isModel || !userId) {
      setHostUnreadCount(0);
      return;
    }

    api
      .get('/host/messages')
      .then((res) => {
        if (res.data?.success) {
          setHostUnreadCount(Number(res.data.unreadTotal) || 0);
        }
      })
      .catch(() => {});

    if (socket?.connected) {
      socket.emit('private-chat:host-subscribe', { user: userRef.current });
    }
  }, [isModel, userId, socket]);

  return (
    <SocketContext.Provider value={{ socket, onlineCount, hostUnreadCount, setHostUnreadCount }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
