import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoungeChatPanel from '../components/LoungeChatPanel';

export const LiveChatRoom = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login?redirect=/chat" replace />;
  }

  return <LoungeChatPanel />;
};

export default LiveChatRoom;
