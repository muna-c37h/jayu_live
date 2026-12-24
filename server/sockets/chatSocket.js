import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

const resolveVerifiedUser = (clientUser) => {
  if (!clientUser) return null;
  const uid = clientUser.id || clientUser._id;
  if (uid) {
    const stored = memoryStore.users.find((u) => u._id === uid || u.id === uid);
    if (stored) return stored;
  }
  if (clientUser.email) {
    const byEmail = memoryStore.users.find((u) => u.email === clientUser.email);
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

export const registerChatSocket = (io, socket) => {
  // ---------------------------------------------------------------
  // 1. PUBLIC GROUP CHAT & LIVE AC / VC CALL
  // ---------------------------------------------------------------
  socket.on('public-chat:join', async ({ user }) => {
    try {
      if (!user) {
        return socket.emit('public-chat:error', {
          message: 'Please log in to enter the public community lounge.',
        });
      }

      const room = 'public_group_chat';
      socket.join(room);
      socket.publicChatUser = user;

      const sockets = await io.in(room).fetchSockets();
      io.in(room).emit('public-chat:online-count', { count: sockets.length });

      // Send recent message history
      socket.emit('public-chat:history', {
        messages: memoryStore.publicChatMessages.slice(-50),
      });

      // Send current live call state
      socket.emit('public-chat:call-state', memoryStore.loungeCall);

      socket.to(room).emit('public-chat:system-message', {
        message: `${user ? user.name : 'A member'} entered the lounge.`,
        type: 'join',
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('[Public Chat Join Error]', err.message);
    }
  });

  // Start AC (Audio Call) or VC (Video Call) in Public Lounge (ONLY JAZZ CAN START)
  socket.on('public-chat:start-call', ({ type = 'vc', user }) => {
    try {
      const room = 'public_group_chat';
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      if (!isModel) {
        return socket.emit('public-chat:error', {
          message: 'Only Jazz has permission to start Live AC (Audio Call) or VC (Video Call) in the Public Lounge.',
        });
      }

      const userId = user ? (user.id || user._id) : socket.id;
      const userName = user ? user.name : 'Jazz';
      const userRole = 'model';
      const userAvatar = user ? user.avatar : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';

      memoryStore.loungeCall = {
        isActive: true,
        type, // 'vc' or 'ac'
        hostName: userName,
        hostId: userId,
        startedAt: new Date(),
        clientVideoAllowed: false, // by default only Jazz has video on stage unless Jazz opens VC
        clientAudioAllowed: true,  // clients can speak unless Jazz mutes them
        participants: [
          {
            id: userId,
            socketId: socket.id,
            name: userName,
            role: userRole,
            avatar: userAvatar,
            micOn: true,
            cameraOn: type === 'vc',
            canSpeak: true,
            canVideo: true,
            isMutedByHost: false,
            joinedAt: new Date(),
          },
        ],
      };

      // Broadcast call state to all lounge participants
      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);

      // Add announcement to chat
      const callLabel = type === 'vc' ? '🎥 Live Video Call (VC)' : '📞 Live Audio Call (AC)';
      const msgObj = {
        _id: `sys_${Date.now()}`,
        senderName: 'SYSTEM',
        senderRole: 'system',
        message: `📢 ${userName} started a ${callLabel} in the Public Lounge! Click "Join Call" to jump in.`,
        createdAt: new Date(),
      };
      memoryStore.publicChatMessages.push(msgObj);
      io.in(room).emit('public-chat:new-message', msgObj);
    } catch (err) {
      console.error('[Public Chat Start Call Error]', err.message);
    }
  });

  // Join existing AC / VC call
  socket.on('public-chat:join-call', ({ user, cameraOn = false, micOn = false }) => {
    try {
      if (!user) {
        return socket.emit('public-chat:error', {
          message: 'Authentication required. Please log in to join live calls.',
        });
      }

      const room = 'public_group_chat';
      const userId = user ? (user.id || user._id) : socket.id;
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');
      const userName = user ? user.name : (isModel ? 'Jazz' : 'Guest Client');
      const userRole = isModel ? 'model' : 'client';
      const userAvatar = user ? user.avatar : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';

      if (!memoryStore.loungeCall.isActive) {
        if (!isModel) {
          return socket.emit('public-chat:error', {
            message: 'There is no active call. Waiting for Jazz to start a call.',
          });
        }
        memoryStore.loungeCall.isActive = true;
        memoryStore.loungeCall.type = cameraOn ? 'vc' : 'ac';
        memoryStore.loungeCall.hostName = userName;
        memoryStore.loungeCall.hostId = userId;
        memoryStore.loungeCall.startedAt = new Date();
        memoryStore.loungeCall.clientVideoAllowed = false;
        memoryStore.loungeCall.clientAudioAllowed = true;
      }

      // Check client video and audio permissions
      const canVideo = isModel || Boolean(memoryStore.loungeCall.clientVideoAllowed);
      const canSpeak = isModel || Boolean(memoryStore.loungeCall.clientAudioAllowed);

      // Check if already in participants
      const existingIdx = memoryStore.loungeCall.participants.findIndex(
        (p) => p.id === userId || p.socketId === socket.id
      );

      if (existingIdx !== -1) {
        const prev = memoryStore.loungeCall.participants[existingIdx];
        prev.socketId = socket.id;
        prev.micOn = prev.canSpeak ? micOn : false;
        prev.cameraOn = prev.canVideo ? cameraOn : false;
      } else {
        memoryStore.loungeCall.participants.push({
          id: userId,
          socketId: socket.id,
          name: userName,
          role: userRole,
          avatar: userAvatar,
          micOn: canSpeak ? micOn : false,
          cameraOn: canVideo ? cameraOn : false,
          canSpeak,
          canVideo,
          isMutedByHost: false,
          joinedAt: new Date(),
        });
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);

      // Notify others in call
      socket.to(room).emit('lounge:peer-joined', {
        socketId: socket.id,
        user: { id: userId, name: userName, role: userRole, avatar: userAvatar, cameraOn: canVideo && cameraOn, micOn: canSpeak && micOn },
      });

      // System notification in public chat so everyone sees who joined
      io.in(room).emit('public-chat:system-message', {
        message: `🎙️ ${userName} (${isModel ? 'Host' : 'Client'}) joined the live ${memoryStore.loungeCall.type === 'vc' ? 'Video' : 'Audio'} call.`,
        type: 'call-join',
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('[Public Chat Join Call Error]', err.message);
    }
  });

  // Host (Jazz) individual participant moderator control: Mute/Unmute, Allow/Disable VC, Kick
  socket.on('public-chat:host-participant-control', ({ targetUserId, targetSocketId, action, value, user }) => {
    try {
      const room = 'public_group_chat';
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      if (!isModel) {
        return socket.emit('public-chat:error', {
          message: 'Only Jazz has host moderator privileges.',
        });
      }

      const participant = memoryStore.loungeCall.participants.find(
        (p) => p.id === targetUserId || p.socketId === targetSocketId
      );

      if (!participant) return;

      if (action === 'mute') {
        participant.micOn = false;
        participant.isMutedByHost = true;
        participant.canSpeak = false;
        if (targetSocketId) {
          io.to(targetSocketId).emit('public-chat:host-action-target', {
            action: 'mute',
            message: 'Jazz (Host) has muted your microphone.',
          });
        }
      } else if (action === 'unmute') {
        participant.isMutedByHost = false;
        participant.canSpeak = true;
        participant.micOn = true;
        if (targetSocketId) {
          io.to(targetSocketId).emit('public-chat:host-action-target', {
            action: 'unmute',
            message: 'Jazz (Host) has unmuted you and allowed you to speak.',
          });
        }
      } else if (action === 'allow-video') {
        participant.canVideo = true;
        if (targetSocketId) {
          io.to(targetSocketId).emit('public-chat:host-action-target', {
            action: 'allow-video',
            message: 'Jazz (Host) has granted you permission to open your camera (VC)!',
          });
        }
      } else if (action === 'disable-video') {
        participant.canVideo = false;
        participant.cameraOn = false;
        if (targetSocketId) {
          io.to(targetSocketId).emit('public-chat:host-action-target', {
            action: 'disable-video',
            message: 'Jazz (Host) has closed your camera feed.',
          });
        }
      } else if (action === 'kick') {
        memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
          (p) => p.id !== targetUserId && p.socketId !== targetSocketId
        );
        if (targetSocketId) {
          io.to(targetSocketId).emit('public-chat:host-action-target', {
            action: 'kick',
            message: 'Jazz (Host) has removed you from the live call stage.',
          });
        }
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
    } catch (err) {
      console.error('[Host Participant Control Error]', err.message);
    }
  });

  // Host (Jazz) global mute all clients
  socket.on('public-chat:host-mute-all', ({ user }) => {
    try {
      const room = 'public_group_chat';
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      if (!isModel) return;

      memoryStore.loungeCall.participants.forEach((p) => {
        if (p.role !== 'model') {
          p.micOn = false;
          p.isMutedByHost = true;
          p.canSpeak = false;
          if (p.socketId) {
            io.to(p.socketId).emit('public-chat:host-action-target', {
              action: 'mute',
              message: 'Jazz has muted all client microphones.',
            });
          }
        }
      });

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      io.in(room).emit('public-chat:system-message', {
        message: '🔇 Jazz has muted all client microphones on stage.',
        type: 'mute-all',
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('[Host Mute All Error]', err.message);
    }
  });

  // Host (Jazz) toggle open VC / no open VC for clients
  socket.on('public-chat:host-toggle-client-video', ({ allowed, user }) => {
    try {
      const room = 'public_group_chat';
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      if (!isModel) return;

      memoryStore.loungeCall.clientVideoAllowed = allowed;
      memoryStore.loungeCall.participants.forEach((p) => {
        if (p.role !== 'model') {
          p.canVideo = allowed;
          if (!allowed) {
            p.cameraOn = false;
            if (p.socketId) {
              io.to(p.socketId).emit('public-chat:host-action-target', {
                action: 'disable-video',
                message: 'Jazz has closed client video feeds (Host Only Video mode).',
              });
            }
          }
        }
      });

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      io.in(room).emit('public-chat:system-message', {
        message: allowed
          ? '🎥 Jazz has OPENED VC (camera) permissions for clients!'
          : '🔒 Jazz has CLOSED client VC (only Jazz video is visible).',
        type: 'vc-permission',
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('[Host Toggle Client Video Error]', err.message);
    }
  });

  // Toggle media (mic / camera) by participant
  socket.on('public-chat:toggle-media', ({ micOn, cameraOn, user }) => {
    try {
      const room = 'public_group_chat';
      const userId = user ? (user.id || user._id) : socket.id;
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      const p = memoryStore.loungeCall.participants.find(
        (part) => part.id === userId || part.socketId === socket.id
      );

      if (p) {
        // Enforce host restrictions on clients
        if (!isModel) {
          if (micOn === true && p.isMutedByHost) {
            return socket.emit('public-chat:error', {
              message: 'You have been muted by Jazz. Only Jazz can unmute you.',
            });
          }
          if (cameraOn === true && !p.canVideo && !memoryStore.loungeCall.clientVideoAllowed) {
            return socket.emit('public-chat:error', {
              message: 'Jazz has not opened VC for clients. Camera access is restricted by host.',
            });
          }
        }

        if (micOn !== undefined) p.micOn = micOn;
        if (cameraOn !== undefined) p.cameraOn = cameraOn;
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
      const userId = user ? (user.id || user._id) : socket.id;
      const userName = user ? user.name : 'Participant';

      memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
        (p) => p.id !== userId && p.socketId !== socket.id
      );

      if (memoryStore.loungeCall.participants.length === 0) {
        memoryStore.loungeCall.isActive = false;
      }

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);
      socket.to(room).emit('lounge:peer-left', { socketId: socket.id, userId });

      io.in(room).emit('public-chat:system-message', {
        message: `🚪 ${userName} left the live call.`,
        type: 'call-leave',
        timestamp: new Date(),
      });
    } catch (err) {
      console.error('[Public Chat Leave Call Error]', err.message);
    }
  });

  // End entire AC / VC call (Jazz only)
  socket.on('public-chat:end-call', ({ user }) => {
    try {
      const room = 'public_group_chat';
      const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host' || user.name === 'Jazz');

      if (!isModel) {
        return socket.emit('public-chat:error', {
          message: 'Only Jazz has permission to end the live call broadcast.',
        });
      }

      const userName = user ? user.name : 'Jazz';

      memoryStore.loungeCall = {
        isActive: false,
        type: 'vc',
        hostName: 'Jazz',
        hostId: 'usr_jazz_model',
        startedAt: null,
        clientVideoAllowed: false,
        clientAudioAllowed: true,
        participants: [],
      };

      io.in(room).emit('public-chat:call-state', memoryStore.loungeCall);

      const msgObj = {
        _id: `sys_${Date.now()}`,
        senderName: 'SYSTEM',
        senderRole: 'system',
        message: `🔴 ${userName} ended the Live AC/VC call session.`,
        createdAt: new Date(),
      };
      memoryStore.publicChatMessages.push(msgObj);
      io.in(room).emit('public-chat:new-message', msgObj);
    } catch (err) {
      console.error('[Public Chat End Call Error]', err.message);
    }
  });

  // WebRTC Signal Relay for Lounge Call (P2P Mesh Signaling)
  socket.on('lounge:signal', ({ targetSocketId, signal, user }) => {
    io.to(targetSocketId).emit('lounge:signal', {
      senderSocketId: socket.id,
      signal,
      user,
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
      message: 'Report received. Our moderation team and Jazz have been notified.',
    });
  });

  // ---------------------------------------------------------------
  // 2. PRIVATE 1-ON-1 CHAT (Jazz <-> Client)
  // ---------------------------------------------------------------
  socket.on('private-chat:join', async ({ conversationId, user }) => {
    try {
      if (!conversationId) return;
      socket.join(conversationId);
      socket.privateRoomId = conversationId;

      if (!memoryStore.privateConversations[conversationId]) {
        memoryStore.privateConversations[conversationId] = [
          {
            _id: `pvt_init_${Date.now()}`,
            senderId: 'usr_jazz_model',
            senderName: 'Jazz',
            senderRole: 'model',
            senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
            message: 'Hello! Thank you for connecting. How can I assist you today?',
            createdAt: new Date(Date.now() - 3600000),
            read: true,
          },
        ];
      }

      // Mark unread messages as read
      memoryStore.privateConversations[conversationId].forEach((m) => {
        if (user && m.senderId !== (user.id || user._id)) {
          m.read = true;
        }
      });

      socket.emit('private-chat:history', {
        conversationId,
        messages: memoryStore.privateConversations[conversationId],
      });
    } catch (err) {
      console.error('[Private Chat Join Error]', err.message);
    }
  });

  socket.on('private-chat:send-message', async ({ conversationId, message, image, user }) => {
    try {
      if ((!message || message.trim() === '') && !image) return;

      const msgObj = {
        _id: `pvt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        conversationId,
        senderId: user ? (user.id || user._id) : 'client',
        senderName: user ? user.name : 'Client',
        senderRole: user ? user.role : 'client',
        senderAvatar: user ? user.avatar : '',
        message: message ? message.trim() : '',
        image: image || null,
        createdAt: new Date(),
        read: false,
      };

      if (!memoryStore.privateConversations[conversationId]) {
        memoryStore.privateConversations[conversationId] = [];
      }
      memoryStore.privateConversations[conversationId].push(msgObj);
      saveMemoryStore();

      io.in(conversationId).emit('private-chat:new-message', msgObj);
    } catch (err) {
      console.error('[Private Chat Send Error]', err.message);
    }
  });

  // Disconnect handling
  socket.on('disconnect', () => {
    // If user was in lounge call, clean up
    if (socket.publicChatUser && memoryStore.loungeCall.isActive) {
      const uId = socket.publicChatUser.id || socket.publicChatUser._id;
      memoryStore.loungeCall.participants = memoryStore.loungeCall.participants.filter(
        (p) => p.id !== uId && p.socketId !== socket.id
      );
      if (memoryStore.loungeCall.participants.length === 0) {
        memoryStore.loungeCall.isActive = false;
      }
      io.in('public_group_chat').emit('public-chat:call-state', memoryStore.loungeCall);
    }
  });
};
