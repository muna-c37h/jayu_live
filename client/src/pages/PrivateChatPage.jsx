import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Send,
  Image as ImageIcon,
  X,
  CheckCheck,
  ArrowLeft,
  MessageSquare,
  Search,
  RefreshCw,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { SOCKET_URL } from '../services/config';

const formatInboxTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  return isToday
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { day: '2-digit', month: 'short' });
};

export const PrivateChatPage = () => {
  const { user } = useAuth();
  const { setHostUnreadCount } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClientId = searchParams.get('clientId') || '';

  const isModel = Boolean(
    user && (user.role === 'model' || user.role === 'admin' || user.role === 'host')
  );
  const userId = user?.id || user?._id || '';

  const [conversations, setConversations] = useState([]);
  const [inboxLoaded, setInboxLoaded] = useState(false);
  const [refreshingInbox, setRefreshingInbox] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClientId, setSelectedClientId] = useState(queryClientId);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [imagePreview, setImagePreview] = useState('');

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const activeConversationRef = useRef('');
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    if (isModel) {
      setSelectedClientId(queryClientId);
    }
  }, [isModel, queryClientId]);

  const activeConversationId = isModel ? selectedClientId : userId;

  useEffect(() => {
    activeConversationRef.current = activeConversationId;
  }, [activeConversationId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchInbox = async (showSpinner = false) => {
    if (!isModel) return;
    if (showSpinner) setRefreshingInbox(true);
    try {
      const res = await api.get('/host/messages');
      if (res.data?.success) {
        const list = res.data.data || [];
        setConversations(list);
        setHostUnreadCount(
          list.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
        );
      }
    } catch (err) {
      console.warn('[Host Messages Load Error]', err.message);
    } finally {
      setInboxLoaded(true);
      if (showSpinner) setRefreshingInbox(false);
    }
  };

  // Initial HTTP load for Host inbox so messages show immediately even before socket connects
  useEffect(() => {
    if (isModel && userId) {
      fetchInbox(false);
    }
  }, [isModel, userId]);

  // Single Socket.IO connection for both Host Inbox and Active Thread
  useEffect(() => {
    if (!userId) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });
    socketRef.current = socket;

    const subscribe = () => {
      if (isModel) {
        socket.emit('private-chat:host-subscribe', { user: userRef.current });
      }
      if (activeConversationRef.current) {
        socket.emit('private-chat:join', {
          conversationId: activeConversationRef.current,
          user: userRef.current,
        });
      }
    };

    if (socket.connected) subscribe();
    socket.on('connect', subscribe);

    socket.on('private-chat:conversations', ({ conversations: list }) => {
      const nextList = list || [];
      setConversations(nextList);
      setInboxLoaded(true);
      setHostUnreadCount(
        nextList.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
      );
    });

    socket.on('private-chat:history', ({ conversationId, messages: history }) => {
      if (conversationId && conversationId !== activeConversationRef.current) return;
      setMessages(history || []);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('private-chat:new-message', (msg) => {
      if (msg.conversationId && msg.conversationId !== activeConversationRef.current) return;
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 100);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId, isModel]);

  // Switch active conversation room cleanly
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !userId) return;

    if (!activeConversationId) {
      setMessages([]);
      socket.emit('private-chat:leave', {});
      return;
    }

    setMessages([]);
    socket.emit('private-chat:join', {
      conversationId: activeConversationId,
      user: userRef.current,
    });
  }, [activeConversationId, userId]);

  const handleSelectConversation = (convId) => {
    setSelectedClientId(convId);
    setInputMessage('');
    setImagePreview('');
    setSearchParams({ clientId: convId });
  };

  const handleBackToInbox = () => {
    setSelectedClientId('');
    setMessages([]);
    setInputMessage('');
    setImagePreview('');
    setSearchParams({});
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!activeConversationId || (!inputMessage.trim() && !imagePreview)) return;

    socketRef.current?.emit('private-chat:send-message', {
      conversationId: activeConversationId,
      message: inputMessage,
      image: imagePreview,
      user: userRef.current,
    });

    setInputMessage('');
    setImagePreview('');
  };

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.conversationId === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.clientName || '').toLowerCase().includes(q) ||
        (c.clientEmail || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
    );
  }, [conversations, searchTerm]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  // HOST INBOX VIEW: list of all users who sent messages to host
  if (isModel && !activeConversationId) {
    return (
      <div className="px-3 py-3 h-[calc(100dvh-130px)] flex flex-col">
        <div className="glass-card p-3 rounded-2xl border border-dark-750 flex items-center justify-between mb-2.5 flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-pink to-brand-purple flex items-center justify-center text-white">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">Messages</h2>
              <span className="text-[10px] text-slate-400 font-semibold">
                {conversations.length} {conversations.length === 1 ? 'client' : 'clients'}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {totalUnread > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-brand-pink text-white text-[10px] font-bold">
                {totalUnread} new
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchInbox(true)}
              className="p-2 rounded-xl bg-dark-850 border border-dark-750 text-slate-300 hover:text-white"
              aria-label="Refresh messages"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingInbox ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {conversations.length >= 3 && (
          <div className="relative mb-2.5 flex-shrink-0">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search user..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-dark-850 border border-dark-750 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-brand-pink"
            />
          </div>
        )}

        <div className="flex-1 glass-card p-2.5 rounded-2xl border border-dark-750 overflow-y-auto space-y-2">
          {!inboxLoaded ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Loading messages...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-600" />
              <p className="text-sm font-bold text-white">No messages yet</p>
              <p className="text-xs text-slate-400">
                When a user sends you a message, they will appear here.
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.conversationId}
                type="button"
                onClick={() => handleSelectConversation(conv.conversationId)}
                className="w-full p-2.5 rounded-xl bg-dark-900/80 hover:bg-dark-850 border border-dark-800 hover:border-brand-pink/40 flex items-center space-x-3 text-left transition"
              >
                <img
                  src={conv.clientAvatar}
                  alt={conv.clientName}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-brand-purple/60 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {conv.clientName}
                    </span>
                    <span className="text-[10px] text-slate-500 flex-shrink-0">
                      {formatInboxTime(conv.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[11px] text-slate-400 truncate">
                      {conv.lastSenderRole === 'model' ? 'You: ' : ''}
                      {conv.lastMessage || 'New message'}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-pink text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // THREAD VIEW (Host viewing selected client, or Client chatting with Jayu)
  const chatAvatar = isModel
    ? selectedConversation?.clientAvatar ||
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200'
    : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
  const chatTitle = isModel
    ? selectedConversation?.clientName || 'Client Chat'
    : 'Jayu (Age 20)';
  const chatSubtitle = isModel
    ? selectedConversation?.clientEmail || 'Private • Encrypted'
    : 'Private • Encrypted';

  return (
    <div className="px-3 py-3 h-[calc(100dvh-130px)] flex flex-col">
      {/* Compact Header */}
      <div className="glass-card p-3 rounded-2xl border border-dark-750 flex items-center justify-between mb-2.5 flex-shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          {isModel && (
            <button
              type="button"
              onClick={handleBackToInbox}
              className="p-1.5 rounded-lg bg-dark-850 border border-dark-750 text-slate-300 hover:text-white flex-shrink-0"
              aria-label="Back to messages"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <img
            src={chatAvatar}
            alt={chatTitle}
            className="w-9 h-9 rounded-full object-cover ring-2 ring-brand-purple flex-shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white leading-tight truncate">{chatTitle}</h2>
            <span className="text-[10px] text-emerald-400 font-semibold block truncate">
              {chatSubtitle}
            </span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 glass-card p-3 rounded-2xl border border-dark-750 overflow-y-auto space-y-3">
        {messages.map((msg) => {
          const isMe = user && (msg.senderId === user.id || msg.senderId === user._id);
          return (
            <div
              key={msg._id}
              className={`flex items-end space-x-2 ${isMe ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              <div className={`max-w-[82%] space-y-1 ${isMe ? 'items-end' : ''}`}>
                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    isMe
                      ? 'bg-gradient-to-r from-brand-pink to-brand-purple text-white'
                      : 'bg-dark-850 text-slate-200 border border-dark-700'
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Attachment"
                      className="max-h-48 rounded-xl mb-1.5 object-cover"
                    />
                  )}
                  {msg.message && <p>{msg.message}</p>}
                </div>
                <div
                  className={`flex items-center space-x-1 text-[10px] text-slate-500 px-1 ${
                    isMe ? 'justify-end' : ''
                  }`}
                >
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {isMe && <CheckCheck className="w-3 h-3 text-brand-pink" />}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Image Preview */}
      {imagePreview && (
        <div className="mt-2 p-2 bg-dark-850 rounded-xl border border-dark-750 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <img src={imagePreview} alt="Preview" className="w-9 h-9 rounded-lg object-cover" />
            <span className="text-xs text-slate-300">Image attached</span>
          </div>
          <button onClick={() => setImagePreview('')} className="p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSendMessage} className="mt-2.5 flex items-center space-x-2 flex-shrink-0">
        <label className="p-2.5 rounded-xl bg-dark-850 text-slate-400 border border-dark-700 cursor-pointer">
          <ImageIcon className="w-5 h-5" />
          <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
        </label>

        <input
          type="text"
          placeholder="Message..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-dark-850 border border-dark-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-brand-pink"
        />

        <button type="submit" className="btn-primary p-2.5 rounded-xl text-white">
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default PrivateChatPage;
