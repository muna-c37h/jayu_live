import React, { useState, useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, X, CheckCheck } from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { SOCKET_URL } from '../services/config';

export const PrivateChatPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [imagePreview, setImagePreview] = useState('');

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host');
  const conversationId = isModel ? 'usr_client_1' : user ? user.id || user._id : 'usr_client_1';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.emit('private-chat:join', { conversationId, user });

    socket.on('private-chat:history', ({ messages: history }) => {
      setMessages(history || []);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('private-chat:new-message', (msg) => {
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 100);
    });

    return () => socket.disconnect();
  }, [conversationId, user]);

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
    if (!inputMessage.trim() && !imagePreview) return;

    socketRef.current?.emit('private-chat:send-message', {
      conversationId,
      message: inputMessage,
      image: imagePreview,
      user,
    });

    setInputMessage('');
    setImagePreview('');
  };

  return (
    <div className="px-3 py-3 h-[calc(100dvh-130px)] flex flex-col">
      {/* Compact Header */}
      <div className="glass-card p-3 rounded-2xl border border-dark-750 flex items-center justify-between mb-2.5 flex-shrink-0">
        <div className="flex items-center space-x-2.5">
          <img
            src={
              isModel
                ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200'
                : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
            }
            alt="Chat"
            className="w-9 h-9 rounded-full object-cover ring-2 ring-brand-purple"
          />
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">
              {isModel ? 'Client Chat' : 'Jazz (Age 20)'}
            </h2>
            <span className="text-[10px] text-emerald-400 font-semibold">Private • Encrypted</span>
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
                <div className={`flex items-center space-x-1 text-[10px] text-slate-500 px-1 ${isMe ? 'justify-end' : ''}`}>
                  <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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
