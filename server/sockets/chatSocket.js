import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

const resolveVerifiedUser = (clientUser) => {
  if (!clientUser) return null;
  const uid = clientUser.id || clientUser._id;
  if (uid) {
    const stored = memoryStore.users.find((u) => u._id === uid || u.id === uid);
    if (stored) return stored;
  }
  if (clientUser.email) {
    const emailLower = String(clientUser.email).trim().toLowerCase();
    const byEmail = memoryStore.users.find(
      (u) => (u.email || '').trim().toLowerCase() === emailLower
    );
    if (byEmail) return byEmail;
  }
  return clientUser;
};

const isAdminOrHostUser = (user) => {
  const verified = resolveVerifiedUser(user);
  return Boolean(
    verified &&
      (verified.role === 'model' || verified.role === 'admin' || verified.role === 'host')
  );
};

const notifyOtherCallParticipants = (io, senderSocketId, event, payload) => {
  memoryStore.loungeCall.participants.forEach((p) => {
    if (p.socketId && p.socketId !== senderSocketId) {
      io.to(p.socketId).emit(event, payload);
    }
  });
};

const resetLoungeCall = () => {
  memoryStore.loungeCall = {
    isActive: false,
    type: 'vc',
    hostName: 'Jayu',
    hostId: 'usr_jayu_model',
    hostSocketId: '',
    startedAt: null,
    clientVideoAllowed: false,
    clientAudioAllowed: true,
    participants: [],
  };
};

const HOST_INBOX_ROOM = 'host_private_inbox';

const isHostRole = (role) => role === 'model' || role === 'admin' || role === 'host';

export const buildHostInboxList = () => {
  const entries = Object.entries(memoryStore.privateConversations || {});
  const list = [];

  for (const [conversationId, messages] of entries) {
    if (!Array.isArray(messages) || messages.length === 0) continue;

    // Only show users who have actually sent a message to the host
    const clientMessages = messages.filter((m) => !isHostRole(m.senderRole));
    if (clientMessages.length === 0) continue;

    const latestClientMsg = clientMessages[clientMessages.length - 1];
    const lastMsg = messages[messages.length - 1];
    const userRecord = memoryStore.users.find(
      (u) => (u.id || u._id) === conversationId || (latestClientMsg.senderId && (u.id || u._id) === latestClientMsg.senderId)
    );
    const unreadCount = clientMessages.filter((m) => !m.read).length;

    list.push({
      conversationId,
      clientId: userRecord?.id || userRecord?._id || latestClientMsg.senderId || conversationId,
      clientName: userRecord?.name || latestClientMsg.senderName || 'Client',
      clientEmail: userRecord?.email || '',
      clientAvatar:
        userRecord?.avatar ||
        latestClientMsg.senderAvatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
      lastMessage: lastMsg.message || (lastMsg.image ? 'Photo' : ''),
      lastMessageAt: lastMsg.createdAt,
      lastSenderRole: lastMsg.senderRole || 'client',
      unreadCount,
    });
  }

  list.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
  return list;
};

export const registerChatSocket = (io, socket) => {
  // ---------------------------------------------------------------
  // 1. PUBLIC GROUP CHAT & LIVE AC / VC CALL
  // ---------------------------------------------------------------
  socket.on('public-chat:join', async ({ user }) => {
    try {
      const verifiedUser = resolveVerifiedUser(user);
      if (!verifiedUser) {
        return socket.emit('public-chat:error', {
          message: 'Please log in to enter the public community lounge.',
        });
      }

      const room = 'public_group_chat';
      socket.join(room);
      socket.publicChatUser = verifiedUser;

      const sockets = await io.in(room).fetchSockets();
      io.in(room).emit('public-chat:online-count', { count: sockets.length });

      // Send recent chat messages only (no system event spam)
      socket.emit('public-chat:history', {
        messages: memoryStore.publicChatMessages
          .filter((m) => m.senderRole !== 'system' && m.senderName !== 'SYSTEM')
          .slice(-50),
      });

      // Send current live call state
      socket.emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Public Chat Join Error]', err.message);
    }
  });

  // Start AC (Audio Call) or VC (Video Call) in Public Lounge (Host only)
  socket.on('public-chat:start-call', ({ type = 'vc', user, micOn = true, cameraOn }) => {
    try {
      const room = 'public_group_chat';
      const verifiedUser = resolveVerifiedUser(user);
      const isModel = isAdminOrHostUser(verifiedUser);

      if (!isModel) {
        return socket.emit('public-chat:error', {
          message: 'Only Jayu has permission to start Live AC or VC in the Lounge.',
        });
      }

      const callType = type === 'ac' ? 'ac' : 'vc';
      const userId = verifiedUser.id || verifiedUser._id || socket.id;
      const userName = verifiedUser.name || 'Jayu';
      const userAvatar =
        verifiedUser.avatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';
      const initialCameraOn = cameraOn !== undefined ? Boolean(cameraOn) : callType === 'vc';

      socket.join(room);
      socket.publicChatUser = verifiedUser;

      memoryStore.loungeCall = {
        isActive: true,
        type: callType,
        hostName: userName,
        hostId: userId,
        hostSocketId: socket.id,
        startedAt: new Date(),
        clientVideoAllowed: false,
        clientAudioAllowed: true,
        participants: [
          {
            id: userId,
            socketId: socket.id,
            name: userName,
            role: 'model',
            avatar: userAvatar,
            micOn: Boolean(micOn),
            cameraOn: initialCameraOn,
            canSpeak: true,
            canVideo: true,
            isMutedByHost: false,
            joinedAt: new Date(),
          },
        ],
      };

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Public Chat Start Call Error]', err.message);
    }
  });

  // Join existing AC / VC call
  socket.on('public-chat:join-call', ({ user, cameraOn = false, micOn = false }) => {
    try {
      const verifiedUser = resolveVerifiedUser(user);
      if (!verifiedUser) {
        return socket.emit('public-chat:error', {
          message: 'Authentication required. Please log in to join live calls.',
        });
      }

      const room = 'public_group_chat';
      socket.join(room);
      socket.publicChatUser = verifiedUser;

      const userId = verifiedUser.id || verifiedUser._id || socket.id;
      const isModel = isAdminOrHostUser(verifiedUser);
      const userName = verifiedUser.name || (isModel ? 'Jayu' : 'Client');
      const userRole = isModel ? 'model' : 'client';
      const userAvatar =
        verifiedUser.avatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';

      if (!memoryStore.loungeCall.isActive) {
        if (!isModel) {
          return socket.emit('public-chat:error', {
            message: 'There is no active call right now.',
          });
        }
        memoryStore.loungeCall.isActive = true;
        memoryStore.loungeCall.type = cameraOn ? 'vc' : 'ac';
        memoryStore.loungeCall.hostName = userName;
        memoryStore.loungeCall.hostId = userId;
        memoryStore.loungeCall.hostSocketId = socket.id;
        memoryStore.loungeCall.startedAt = new Date();
        memoryStore.loungeCall.clientVideoAllowed = false;
        memoryStore.loungeCall.clientAudioAllowed = true;
      }

      if (isModel) {
        memoryStore.loungeCall.hostSocketId = socket.id;
        memoryStore.loungeCall.hostId = userId;
        memoryStore.loungeCall.hostName = userName;
      }

      const canVideo = isModel || Boolean(memoryStore.loungeCall.clientVideoAllowed);
      const canSpeak = isModel || Boolean(memoryStore.loungeCall.clientAudioAllowed);

      const existingIdx = memoryStore.loungeCall.participants.findIndex(
        (p) => p.id === userId || p.socketId === socket.id
      );

      if (existingIdx !== -1) {
        const prev = memoryStore.loungeCall.participants[existingIdx];
        const oldSocketId = prev.socketId;
        if (oldSocketId && oldSocketId !== socket.id) {
          notifyOtherCallParticipants(io, socket.id, 'lounge:peer-left', {
            socketId: oldSocketId,
            userId,
          });
        }
        prev.socketId = socket.id;
        prev.name = userName;
        prev.avatar = userAvatar;
        prev.role = userRole;
        prev.canSpeak = isModel ? true : prev.isMutedByHost ? false : canSpeak;
        prev.canVideo = isModel ? true : prev.canVideo || canVideo;
        prev.micOn = prev.canSpeak ? Boolean(micOn) : false;
        prev.cameraOn = prev.canVideo ? Boolean(cameraOn) : false;
      } else {
        memoryStore.loungeCall.participants.push({
          id: userId,
          socketId: socket.id,
          name: userName,
          role: userRole,
          avatar: userAvatar,
          micOn: canSpeak ? Boolean(micOn) : false,
          cameraOn: canVideo ? Boolean(cameraOn) : false,
          canSpeak,
          canVideo,
          isMutedByHost: false,
          joinedAt: new Date(),
        });
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);

      // Existing call participants initiate WebRTC offers to the joining peer
      notifyOtherCallParticipants(io, socket.id, 'lounge:peer-joined', {
        socketId: socket.id,
        user: {
          id: userId,
          name: userName,
          role: userRole,
          avatar: userAvatar,
          cameraOn: canVideo && Boolean(cameraOn),
          micOn: canSpeak && Boolean(micOn),
        },
      });
    } catch (err) {
      console.error('[Public Chat Join Call Error]', err.message);
    }
  });

  // Host individual participant moderator control: Mute/Unmute, Allow/Disable VC, Kick
  socket.on('public-chat:host-participant-control', ({ targetUserId, targetSocketId, action, user }) => {
    try {
      const room = 'public_group_chat';
      if (!isAdminOrHostUser(user)) {
        return socket.emit('public-chat:error', {
          message: 'Only Jayu has host moderator privileges.',
        });
      }

      const participant = memoryStore.loungeCall.participants.find(
        (p) => p.id === targetUserId || p.socketId === targetSocketId
      );

      if (!participant) return;
      const pSocketId = participant.socketId || targetSocketId;

      if (action === 'mute') {
        participant.micOn = false;
        participant.isMutedByHost = true;
        participant.canSpeak = false;
        if (pSocketId) {
          io.to(pSocketId).emit('public-chat:host-action-target', {
            action: 'mute',
            message: 'Jayu muted your microphone.',
          });
        }
      } else if (action === 'unmute') {
        participant.isMutedByHost = false;
        participant.canSpeak = true;
        participant.micOn = true;
        if (pSocketId) {
          io.to(pSocketId).emit('public-chat:host-action-target', {
            action: 'unmute',
            message: 'Jayu unmuted your microphone.',
          });
        }
      } else if (action === 'allow-video') {
        participant.canVideo = true;
        if (pSocketId) {
          io.to(pSocketId).emit('public-chat:host-action-target', {
            action: 'allow-video',
            message: 'Jayu allowed you to turn on your camera.',
          });
        }
      } else if (action === 'disable-video') {
        participant.canVideo = false;
        participant.cameraOn = false;
        if (pSocketId) {
          io.to(pSocketId).emit('public-chat:host-action-target', {
            action: 'disable-video',
            message: 'Jayu turned off your camera.',
          });
        }
      } else if (action === 'kick') {
        memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
          (p) => p.id !== participant.id && p.socketId !== pSocketId
        );
        if (pSocketId) {
          io.to(pSocketId).emit('public-chat:host-action-target', {
            action: 'kick',
            message: 'Jayu removed you from the call.',
          });
          notifyOtherCallParticipants(io, pSocketId, 'lounge:peer-left', {
            socketId: pSocketId,
            userId: participant.id,
          });
        }
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Host Participant Control Error]', err.message);
    }
  });

  // Host global mute all clients
  socket.on('public-chat:host-mute-all', ({ user }) => {
    try {
      const room = 'public_group_chat';
      if (!isAdminOrHostUser(user)) return;

      memoryStore.loungeCall.participants.forEach((p) => {
        if (p.role !== 'model') {
          p.micOn = false;
          p.isMutedByHost = true;
          p.canSpeak = false;
          if (p.socketId) {
            io.to(p.socketId).emit('public-chat:host-action-target', {
              action: 'mute',
              message: 'Jayu muted all client microphones.',
            });
          }
        }
      });

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Host Mute All Error]', err.message);
    }
  });

  // Host toggle open VC / lock VC for clients
  socket.on('public-chat:host-toggle-client-video', ({ allowed, user }) => {
    try {
      const room = 'public_group_chat';
      if (!isAdminOrHostUser(user)) return;

      const isAllowed = Boolean(allowed);
      memoryStore.loungeCall.clientVideoAllowed = isAllowed;
      memoryStore.loungeCall.participants.forEach((p) => {
        if (p.role !== 'model') {
          p.canVideo = isAllowed;
          if (!isAllowed) {
            p.cameraOn = false;
            if (p.socketId) {
              io.to(p.socketId).emit('public-chat:host-action-target', {
                action: 'disable-video',
                message: 'Jayu locked client cameras.',
              });
            }
          }
        }
      });

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Host Toggle Client Video Error]', err.message);
    }
  });

  // Toggle media (mic / camera) by participant
  socket.on('public-chat:toggle-media', ({ micOn, cameraOn, user }) => {
    try {
      const room = 'public_group_chat';
      const verifiedUser = resolveVerifiedUser(user);
      const userId = verifiedUser ? verifiedUser.id || verifiedUser._id : socket.id;
      const isModel = isAdminOrHostUser(verifiedUser);

      const p = memoryStore.loungeCall.participants.find(
        (part) => part.id === userId || part.socketId === socket.id
      );

      if (p) {
        if (!isModel) {
          if (micOn === true && p.isMutedByHost) {
            return socket.emit('public-chat:error', {
              message: 'You are muted by Jayu.',
            });
          }
          if (cameraOn === true && !p.canVideo && !memoryStore.loungeCall.clientVideoAllowed) {
            return socket.emit('public-chat:error', {
              message: 'VC is locked by Jayu.',
            });
          }
        }

        if (micOn !== undefined) p.micOn = Boolean(micOn);
        if (cameraOn !== undefined) p.cameraOn = Boolean(cameraOn);
        io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      }
    } catch (err) {
      console.error('[Public Chat Toggle Media Error]', err.message);
    }
  });

  // Leave AC / VC call
  socket.on('public-chat:leave-call', ({ user }) => {
    try {
      const room = 'public_group_chat';
      const verifiedUser = resolveVerifiedUser(user);
      const userId = verifiedUser ? verifiedUser.id || verifiedUser._id : socket.id;

      memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
        (p) => p.id !== userId && p.socketId !== socket.id
      );

      if (memoryStore.loungeCall.participants.length === 0) {
        resetLoungeCall();
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      notifyOtherCallParticipants(io, socket.id, 'lounge:peer-left', {
        socketId: socket.id,
        userId,
      });
    } catch (err) {
      console.error('[Public Chat Leave Call Error]', err.message);
    }
  });

  // End entire AC / VC call (Host only)
  socket.on('public-chat:end-call', ({ user }) => {
    try {
      const room = 'public_group_chat';
      if (!isAdminOrHostUser(user)) {
        return socket.emit('public-chat:error', {
          message: 'Only Jayu has permission to end the live call.',
        });
      }

      resetLoungeCall();
      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      io.in(room).emit('lounge:call-ended');
    } catch (err) {
      console.error('[Public Chat End Call Error]', err.message);
    }
  });

  // WebRTC Signal Relay for Lounge Call (P2P Mesh Signaling)
  socket.on('lounge:signal', ({ targetSocketId, signal }) => {
    if (!targetSocketId || !signal) return;
    io.to(targetSocketId).emit('lounge:signal', {
      senderSocketId: socket.id,
      signal,
    });
  });

  // Regular Chat Message Sending (ONLY Admin / Host can upload pics in group chat)
  socket.on('public-chat:send-message', async ({ message, image, user }) => {
    try {
      const verifiedUser = resolveVerifiedUser(user);
      if (!verifiedUser) {
        return socket.emit('public-chat:error', {
          message: 'Authentication required. Please log in to send messages.',
        });
      }

      const canUploadPic = isAdminOrHostUser(verifiedUser);
      if (image && !canUploadPic) {
        return socket.emit('public-chat:error', {
          message: 'Only admin/host can upload pictures in the group chat.',
        });
      }

      if ((!message || message.trim() === '') && !image) return;

      const room = 'public_group_chat';
      const msgObj = {
        _id: `pmsg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        senderId: verifiedUser.id || verifiedUser._id || 'guest',
        senderName: verifiedUser.name || 'Anonymous',
        senderRole: verifiedUser.role || 'client',
        senderAvatar: verifiedUser.avatar || '',
        message: message ? message.trim() : '',
        image: canUploadPic && image ? image : null,
        createdAt: new Date(),
      };

      memoryStore.publicChatMessages.push(msgObj);
      if (memoryStore.publicChatMessages.length > 200) {
        memoryStore.publicChatMessages.shift();
      }
      saveMemoryStore();

      io.in(room).emit('public-chat:new-message', msgObj);
    } catch (err) {
      console.error('[Public Chat Send Error]', err.message);
    }
  });

  // Admin/Host deletes a message in group chat
  socket.on('public-chat:delete-message', ({ messageId, user }) => {
    try {
      if (!isAdminOrHostUser(user)) {
        return socket.emit('public-chat:error', {
          message: 'Only admin/host can delete messages.',
        });
      }
      memoryStore.publicChatMessages = memoryStore.publicChatMessages.filter(
        (m) => m._id !== messageId
      );
      saveMemoryStore();
      io.in('public_group_chat').emit('public-chat:message-deleted', { messageId });
    } catch (err) {
      console.error('[Public Chat Delete Error]', err.message);
    }
  });

  // Report message in public chat
  socket.on('public-chat:report-message', ({ messageId, reason, user }) => {
    console.log(`[Public Chat Report] Message ${messageId} reported by ${user ? user.name : 'user'}: ${reason}`);
    socket.emit('public-chat:report-acknowledged', {
      message: 'Report received. Our moderation team and Jayu have been notified.',
    });
  });

  // ---------------------------------------------------------------
  // 2. PRIVATE 1-ON-1 CHAT (Jayu <-> Client)
  // ---------------------------------------------------------------
  socket.on('private-chat:host-subscribe', ({ user }) => {
    try {
      if (!isAdminOrHostUser(user)) return;
      socket.join(HOST_INBOX_ROOM);
      socket.emit('private-chat:conversations', { conversations: buildHostInboxList() });
    } catch (err) {
      console.error('[Private Chat Inbox Subscribe Error]', err.message);
    }
  });

  socket.on('private-chat:leave', ({ conversationId }) => {
    if (conversationId) {
      socket.leave(conversationId);
      if (socket.privateRoomId === conversationId) {
        socket.privateRoomId = null;
      }
    } else if (socket.privateRoomId) {
      socket.leave(socket.privateRoomId);
      socket.privateRoomId = null;
    }
  });

  socket.on('private-chat:join', async ({ conversationId, user }) => {
    try {
      const verifiedUser = resolveVerifiedUser(user);
      if (!verifiedUser) return;

      const isModel = isAdminOrHostUser(verifiedUser);
      const userId = verifiedUser.id || verifiedUser._id;
      const targetConversationId = isModel ? conversationId : userId;
      if (!targetConversationId) return;

      // Leave previous thread room so switching chats never mixes messages
      if (socket.privateRoomId && socket.privateRoomId !== targetConversationId) {
        socket.leave(socket.privateRoomId);
      }

      socket.join(targetConversationId);
      socket.privateRoomId = targetConversationId;

      if (!memoryStore.privateConversations[targetConversationId]) {
        memoryStore.privateConversations[targetConversationId] = [
          {
            _id: `pvt_init_${Date.now()}`,
            conversationId: targetConversationId,
            senderId: 'usr_jayu_model',
            senderName: 'Jayu',
            senderRole: 'model',
            senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
            message: 'Hello! Thank you for connecting. How can I assist you today?',
            createdAt: new Date(Date.now() - 3600000),
            read: true,
          },
        ];
      }

      // Mark unread messages from the other party as read
      let readChanged = false;
      memoryStore.privateConversations[targetConversationId].forEach((m) => {
        if (m.senderId !== userId && !m.read) {
          m.read = true;
          readChanged = true;
        }
      });
      if (readChanged) {
        saveMemoryStore();
        io.in(HOST_INBOX_ROOM).emit('private-chat:conversations', {
          conversations: buildHostInboxList(),
        });
      }

      socket.emit('private-chat:history', {
        conversationId: targetConversationId,
        messages: memoryStore.privateConversations[targetConversationId],
      });
    } catch (err) {
      console.error('[Private Chat Join Error]', err.message);
    }
  });

  socket.on('private-chat:send-message', async ({ conversationId, message, image, user }) => {
    try {
      const verifiedUser = resolveVerifiedUser(user);
      if (!verifiedUser) return;
      if ((!message || message.trim() === '') && !image) return;

      const isModel = isAdminOrHostUser(verifiedUser);
      const userId = verifiedUser.id || verifiedUser._id;
      const targetConversationId = isModel ? conversationId : userId;
      if (!targetConversationId) return;

      const msgObj = {
        _id: `pvt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        conversationId: targetConversationId,
        senderId: userId,
        senderName: verifiedUser.name || (isModel ? 'Jayu' : 'Client'),
        senderRole: isModel ? 'model' : 'client',
        senderAvatar: verifiedUser.avatar || '',
        message: message ? message.trim() : '',
        image: image || null,
        createdAt: new Date(),
        read: false,
      };

      if (!memoryStore.privateConversations[targetConversationId]) {
        memoryStore.privateConversations[targetConversationId] = [];
      }
      memoryStore.privateConversations[targetConversationId].push(msgObj);
      saveMemoryStore();

      io.in(targetConversationId).emit('private-chat:new-message', msgObj);
      io.in(HOST_INBOX_ROOM).emit('private-chat:conversations', {
        conversations: buildHostInboxList(),
      });
    } catch (err) {
      console.error('[Private Chat Send Error]', err.message);
    }
  });

  // Disconnect handling
  socket.on('disconnect', async () => {
    const room = 'public_group_chat';
    if (socket.publicChatUser) {
      try {
        const sockets = await io.in(room).fetchSockets();
        io.in(room).emit('public-chat:online-count', { count: sockets.length });
      } catch (e) {}
    }

    // Clean up participant from active lounge call and notify remaining peers
    if (memoryStore.loungeCall.isActive) {
      const wasInCall = memoryStore.loungeCall.participants.find((p) => p.socketId === socket.id);
      if (wasInCall) {
        memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
          (p) => p.socketId !== socket.id
        );
        if (memoryStore.loungeCall.participants.length === 0) {
          resetLoungeCall();
        }
        io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
        notifyOtherCallParticipants(io, socket.id, 'lounge:peer-left', {
          socketId: socket.id,
          userId: wasInCall.id,
        });
      }
    }
  });
};
