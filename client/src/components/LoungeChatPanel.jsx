import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Image as ImageIcon,
  Sparkles,
  AlertTriangle,
  X,
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  ChevronDown,
  ChevronUp,
  Lock,
  Crown,
  UserX,
  VolumeX,
  Trash2,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import PrivacyShield from './PrivacyShield';
import { SOCKET_URL } from '../services/config';

/**
 * Shared Public Lounge (Group Chat + Live AC/VC) component.
 * Used both at /chat and as Page 3 ("Lounge") inside the Host Admin Panel.
 * Enforces admin-only picture uploads in the group chat.
 */
export const LoungeChatPanel = ({ embedded = false }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [onlineCount, setOnlineCount] = useState(1);
  const [reportModalMessage, setReportModalMessage] = useState(null);
  const [reportSuccess, setReportSuccess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [hostActionToast, setHostActionToast] = useState('');

  const [callState, setCallState] = useState({
    isActive: false,
    type: 'vc',
    hostName: 'Jayu',
    hostId: '',
    clientVideoAllowed: false,
    clientAudioAllowed: true,
    participants: [],
  });

  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [stageExpanded, setStageExpanded] = useState(true);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);

  const isAdmin = Boolean(
    user && (user.role === 'model' || user.role === 'admin' || user.role === 'host')
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!user) return;

    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.emit('public-chat:join', { user });

    socket.on('public-chat:online-count', ({ count }) => setOnlineCount(count));

    socket.on('public-chat:history', ({ messages: history }) => {
      setMessages(history || []);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('public-chat:new-message', (msg) => {
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('public-chat:message-deleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    });

    socket.on('public-chat:system-message', (data) => {
      const sysMsg = {
        _id: `sys_${Date.now()}_${Math.random()}`,
        senderName: 'SYSTEM',
        senderRole: 'system',
        message: data.message,
        createdAt: data.timestamp || new Date(),
      };
      setMessages((prev) => [...prev, sysMsg]);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('public-chat:call-state', (state) => {
      setCallState(state || { isActive: false, type: 'vc', participants: [] });
      const myId = user ? user.id || user._id : socket.id;
      const amIInCall = state?.participants?.some((p) => p.id === myId || p.socketId === socket.id);
      setInCall(Boolean(amIInCall));

      const myParticipant = state?.participants?.find(
        (p) => p.id === myId || p.socketId === socket.id
      );
      if (myParticipant && !isAdmin) {
        if (myParticipant.isMutedByHost) {
          setMicOn(false);
          if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = false));
          }
        }
        if (!myParticipant.canVideo && !state.clientVideoAllowed) {
          setCameraOn(false);
          if (localStreamRef.current) {
            localStreamRef.current.getVideoTracks().forEach((t) => t.stop());
          }
        }
      }
    });

    socket.on('public-chat:host-action-target', ({ action, message }) => {
      setHostActionToast(message);
      setTimeout(() => setHostActionToast(''), 4000);

      if (action === 'mute') {
        localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = false));
        setMicOn(false);
      } else if (action === 'unmute') {
        localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = true));
        setMicOn(true);
      } else if (action === 'disable-video') {
        localStreamRef.current?.getVideoTracks().forEach((t) => t.stop());
        setCameraOn(false);
      } else if (action === 'kick') {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
          localStreamRef.current = null;
        }
        setInCall(false);
      }
    });

    socket.on('public-chat:error', ({ message }) => {
      setErrorMessage(message);
      setTimeout(() => setErrorMessage(''), 3500);
    });

    socket.on('public-chat:report-acknowledged', ({ message }) => {
      setReportSuccess(message);
      setTimeout(() => setReportSuccess(''), 3000);
    });

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      socket.disconnect();
    };
  }, [user, isAdmin]);

  const handleStartLoungeCall = async (type) => {
    if (!isAdmin) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: type === 'vc', audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current && type === 'vc') localVideoRef.current.srcObject = stream;
      setCameraOn(type === 'vc');
      setMicOn(true);
    } catch (err) {}
    setInCall(true);
    setStageExpanded(true);
    socketRef.current?.emit('public-chat:start-call', { type, user });
  };

  const handleJoinLoungeCall = async () => {
    let stream = null;
    try {
      const wantsVideo = Boolean(callState.clientVideoAllowed);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: wantsVideo });
      localStreamRef.current = stream;
      if (localVideoRef.current && wantsVideo) localVideoRef.current.srcObject = stream;
    } catch (e) {}

    const hasAudio = Boolean(stream?.getAudioTracks()?.length > 0);
    const hasVideo = Boolean(stream?.getVideoTracks()?.length > 0);

    setInCall(true);
    setStageExpanded(true);
    setMicOn(hasAudio);
    setCameraOn(hasVideo);

    socketRef.current?.emit('public-chat:join-call', { user, cameraOn: hasVideo, micOn: hasAudio });
  };

  const handleLeaveLoungeCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setInCall(false);
    socketRef.current?.emit('public-chat:leave-call', { user });
  };

  const handleEndLoungeCall = () => {
    if (!isAdmin) return;
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setInCall(false);
    socketRef.current?.emit('public-chat:end-call', { user });
  };

  const toggleMic = () => {
    const myId = user ? user.id || user._id : socketRef.current?.id;
    const myParticipant = callState.participants.find(
      (p) => p.id === myId || p.socketId === socketRef.current?.id
    );
    if (!isAdmin && myParticipant?.isMutedByHost) {
      setErrorMessage('Muted by Jayu.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }
    const next = !micOn;
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) audioTrack.enabled = next;
    }
    setMicOn(next);
    socketRef.current?.emit('public-chat:toggle-media', { micOn: next, cameraOn, user });
  };

  const toggleCamera = async () => {
    const myId = user ? user.id || user._id : socketRef.current?.id;
    const myParticipant = callState.participants.find(
      (p) => p.id === myId || p.socketId === socketRef.current?.id
    );
    const canOpenVc = isAdmin || myParticipant?.canVideo || callState.clientVideoAllowed;
    if (!canOpenVc) {
      setErrorMessage('VC locked by Jayu.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }
    const next = !cameraOn;
    if (next) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      } catch (e) {}
    } else {
      localStreamRef.current?.getVideoTracks().forEach((t) => t.stop());
    }
    setCameraOn(next);
    socketRef.current?.emit('public-chat:toggle-media', { micOn, cameraOn: next, user });
  };

  const handleHostControl = (targetUserId, targetSocketId, action) => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-participant-control', {
      targetUserId,
      targetSocketId,
      action,
      user,
    });
  };

  const handleHostMuteAll = () => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-mute-all', { user });
  };

  const handleHostToggleClientVideo = () => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-toggle-client-video', {
      allowed: !callState.clientVideoAllowed,
      user,
    });
  };

  const handleImageChange = (e) => {
    if (!isAdmin) return;
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    const safeImage = isAdmin ? imagePreview : '';
    if (!inputMessage.trim() && !safeImage) return;
    socketRef.current?.emit('public-chat:send-message', {
      message: inputMessage,
      image: safeImage || null,
      user,
    });
    setInputMessage('');
    setImagePreview('');
  };

  const handleDeleteMessage = (messageId) => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:delete-message', { messageId, user });
  };

  const handleReportMessage = (msgId) => {
    socketRef.current?.emit('public-chat:report-message', {
      messageId: msgId,
      reason: 'Flagged',
      user,
    });
    setReportModalMessage(null);
  };

  return (
    <div
      className={`${
        embedded ? 'h-[calc(100dvh-245px)] min-h-[430px]' : 'px-3 py-3 h-[calc(100dvh-130px)]'
      } flex flex-col no-capture`}
    >
      {/* Compact Header */}
      <div className="glass-card p-2.5 rounded-2xl border border-dark-750 flex items-center justify-between gap-2 mb-2 flex-shrink-0">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-pink to-brand-purple flex items-center justify-center text-white flex-shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <h2 className="text-sm font-bold text-white truncate">Lounge Group Chat</h2>
              {isAdmin && (
                <span className="px-1.5 py-0.5 rounded-md bg-brand-pink/20 text-brand-pink text-[9px] font-black uppercase">
                  Admin
                </span>
              )}
            </div>
            <span className="text-[10px] text-emerald-400 font-semibold">
              {onlineCount} Online • {isAdmin ? 'You can post pics' : 'Pics: Admin Only'}
            </span>
          </div>
        </div>

        {/* Live Actions */}
        <div className="flex items-center space-x-1.5 flex-shrink-0">
          {!callState.isActive ? (
            isAdmin ? (
              <>
                <button
                  onClick={() => handleStartLoungeCall('vc')}
                  className="btn-primary px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Live VC</span>
                </button>
                <button
                  onClick={() => handleStartLoungeCall('ac')}
                  className="btn-secondary px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center space-x-1"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-brand-pink" />
                  <span>Live AC</span>
                </button>
              </>
            ) : (
              <span className="px-2.5 py-1 rounded-xl bg-dark-850 border border-dark-750 text-[10px] text-slate-400">
                Offline
              </span>
            )
          ) : !inCall ? (
            <button
              onClick={handleJoinLoungeCall}
              className="btn-primary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Join Live</span>
            </button>
          ) : (
            <div className="flex items-center space-x-1">
              <button
                onClick={handleLeaveLoungeCall}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40"
              >
                Leave
              </button>
              {isAdmin && (
                <button
                  onClick={handleEndLoungeCall}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-rose-600 text-white"
                >
                  End
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-2 p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-1.5">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {hostActionToast && (
        <div className="mb-2 p-2 rounded-xl bg-brand-pink/20 border border-brand-pink/50 text-white text-xs font-bold flex items-center space-x-1.5">
          <Crown className="w-3.5 h-3.5 text-brand-pink flex-shrink-0" />
          <span>{hostActionToast}</span>
        </div>
      )}

      {/* Live Stage */}
      {callState.isActive && (
        <PrivacyShield isCalling={true}>
          <div className="glass-card rounded-2xl border border-brand-purple/40 mb-2 overflow-hidden flex-shrink-0">
            <div className="px-3 py-2 bg-dark-850 border-b border-dark-750 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-brand-pink animate-ping" />
                <span className="text-xs font-bold text-white">
                  Jayu Live {callState.type === 'vc' ? 'VC' : 'AC'} ({callState.participants.length})
                </span>
              </div>
              <button onClick={() => setStageExpanded(!stageExpanded)} className="p-1 text-slate-400">
                {stageExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {stageExpanded && (
              <div className="p-2.5 bg-dark-900/90 space-y-2.5">
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-brand-pink/50 bg-dark-850 flex items-center justify-center">
                  {callState.type === 'vc' ? (
                    isAdmin ? (
                      <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    ) : (
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=800"
                        alt="Jayu"
                        className="w-full h-full object-cover"
                      />
                    )
                  ) : (
                    <div className="flex flex-col items-center space-y-1.5">
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400"
                        alt="Jayu"
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-brand-pink"
                      />
                      <span className="text-xs font-bold text-white">Jayu Audio Live</span>
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleHostMuteAll}
                      className="py-1.5 rounded-lg bg-dark-800 text-rose-300 border border-rose-500/30 text-[11px] font-bold flex items-center justify-center space-x-1"
                    >
                      <VolumeX className="w-3 h-3" />
                      <span>Mute All</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleHostToggleClientVideo}
                      className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1 border ${
                        callState.clientVideoAllowed
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-brand-pink/20 text-brand-pink border-brand-pink/40'
                      }`}
                    >
                      {callState.clientVideoAllowed ? <VideoOff className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                      <span>{callState.clientVideoAllowed ? 'Lock VC' : 'Open VC'}</span>
                    </button>
                  </div>
                )}

                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {callState.participants.map((p) => {
                    const isParticipantHost = p.role === 'model' || p.role === 'admin' || p.role === 'host';
                    return (
                      <div
                        key={p.socketId || p.id}
                        className="px-2.5 py-1.5 rounded-lg bg-dark-950 border border-dark-800 flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-center space-x-2 min-w-0">
                          <span className="font-bold text-white truncate">{p.name}</span>
                          {p.micOn ? (
                            <Mic className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <MicOff className="w-3 h-3 text-slate-500" />
                          )}
                          {p.cameraOn && <Video className="w-3 h-3 text-brand-pink" />}
                        </div>

                        {isAdmin && !isParticipantHost && (
                          <div className="flex items-center space-x-1">
                            <button
                              type="button"
                              onClick={() => handleHostControl(p.id, p.socketId, p.micOn ? 'mute' : 'unmute')}
                              className="p-1 rounded bg-dark-800 text-slate-300"
                            >
                              {p.micOn ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleHostControl(p.id, p.socketId, p.canVideo ? 'disable-video' : 'allow-video')
                              }
                              className="p-1 rounded bg-dark-800 text-slate-300"
                            >
                              {p.canVideo ? <Video className="w-3 h-3 text-brand-pink" /> : <VideoOff className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHostControl(p.id, p.socketId, 'kick')}
                              className="p-1 rounded bg-dark-800 text-rose-400"
                            >
                              <UserX className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {inCall && (
                  <div className="flex items-center justify-center space-x-2 pt-1">
                    {(() => {
                      const myParticipant = callState.participants.find(
                        (p) => p.id === (user?.id || user?._id) || p.socketId === socketRef.current?.id
                      );
                      const isMutedByHost = !isAdmin && myParticipant?.isMutedByHost;
                      const canOpenVc = isAdmin || myParticipant?.canVideo || callState.clientVideoAllowed;
                      return (
                        <>
                          <button
                            type="button"
                            onClick={toggleMic}
                            disabled={isMutedByHost}
                            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1 ${
                              micOn ? 'bg-dark-800 text-white' : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {micOn ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5" />}
                            <span>{isMutedByHost ? 'Muted' : micOn ? 'Mic On' : 'Mic Off'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={toggleCamera}
                            disabled={!canOpenVc}
                            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1 ${
                              !canOpenVc
                                ? 'bg-dark-850 text-slate-500'
                                : cameraOn
                                ? 'bg-brand-pink/20 text-brand-pink'
                                : 'bg-dark-800 text-slate-300'
                            }`}
                          >
                            {!canOpenVc ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : cameraOn ? (
                              <Video className="w-3.5 h-3.5" />
                            ) : (
                              <VideoOff className="w-3.5 h-3.5" />
                            )}
                            <span>{!canOpenVc ? 'Locked' : cameraOn ? 'Cam On' : 'Cam Off'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={isAdmin ? handleEndLoungeCall : handleLeaveLoungeCall}
                            className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white flex items-center space-x-1"
                          >
                            <PhoneOff className="w-3.5 h-3.5" />
                            <span>{isAdmin ? 'End' : 'Leave'}</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </div>
        </PrivacyShield>
      )}

      {reportSuccess && (
        <div className="mb-2 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          {reportSuccess}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 glass-card p-3 rounded-2xl border border-dark-750 overflow-y-auto space-y-2.5">
        {messages.map((msg) => {
          const isSender = user && (msg.senderId === user.id || msg.senderId === user._id);
          const isJayu =
            msg.senderRole === 'model' || msg.senderRole === 'admin' || msg.senderRole === 'host';
          const isSystem = msg.senderRole === 'system' || msg.senderName === 'SYSTEM';

          if (isSystem) {
            return (
              <div key={msg._id} className="text-center py-0.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] bg-brand-purple/10 text-brand-purpleLight">
                  {msg.message}
                </span>
              </div>
            );
          }

          return (
            <div
              key={msg._id}
              className={`flex items-start space-x-2 ${isSender ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              <img
                src={
                  msg.senderAvatar ||
                  (isJayu
                    ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
                    : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200')
                }
                alt={msg.senderName}
                className="w-7 h-7 rounded-full object-cover flex-shrink-0"
              />

              <div className={`max-w-[80%] space-y-0.5 ${isSender ? 'items-end' : ''}`}>
                <div className="flex items-center space-x-1.5 text-[10px]">
                  <span className={`font-bold ${isJayu ? 'text-brand-pink' : 'text-slate-300'}`}>
                    {msg.senderName}
                  </span>
                  {isJayu && (
                    <span className="px-1 py-0.2 rounded bg-brand-pink/20 text-brand-pink text-[9px] font-bold">
                      HOST
                    </span>
                  )}
                  <span className="text-slate-500">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div
                  className={`p-2.5 rounded-2xl text-xs leading-relaxed ${
                    isJayu
                      ? 'bg-brand-pink/15 border border-brand-pink/30 text-white'
                      : isSender
                      ? 'bg-brand-purple text-white'
                      : 'bg-dark-850 text-slate-200 border border-dark-700'
                  }`}
                >
                  {msg.image && (
                    <img src={msg.image} alt="Attachment" className="max-h-48 rounded-xl mb-1.5 object-cover" />
                  )}
                  {msg.message && <p>{msg.message}</p>}
                </div>

                <div className="flex items-center space-x-2">
                  {!isSender && (
                    <button
                      onClick={() => setReportModalMessage(msg._id)}
                      className="text-[10px] text-slate-500"
                    >
                      Report
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteMessage(msg._id)}
                      className="text-[10px] text-rose-400 flex items-center space-x-0.5"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {isAdmin && imagePreview && (
        <div className="mt-2 p-2 bg-dark-850 rounded-xl border border-dark-750 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <img src={imagePreview} alt="Preview" className="w-9 h-9 rounded-lg object-cover" />
            <span className="text-xs text-slate-300">Admin photo ready</span>
          </div>
          <button onClick={() => setImagePreview('')} className="p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input Bar (Admin can upload pics; clients send text only) */}
      <form onSubmit={handleSendMessage} className="mt-2 flex items-center space-x-2 flex-shrink-0">
        {isAdmin ? (
          <label
            title="Upload photo (Admin only)"
            className="p-2.5 rounded-xl bg-brand-pink/15 text-brand-pink border border-brand-pink/40 cursor-pointer hover:bg-brand-pink/25 transition"
          >
            <ImageIcon className="w-5 h-5" />
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        ) : (
          <div
            title="Only admin can upload pics"
            className="p-2.5 rounded-xl bg-dark-900 text-slate-600 border border-dark-800 flex items-center justify-center"
          >
            <Lock className="w-4 h-4" />
          </div>
        )}

        <input
          type="text"
          placeholder={isAdmin ? 'Message or attach pic...' : 'Message (Admin-only pics)...'}
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-dark-850 border border-dark-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-brand-pink"
        />

        <button type="submit" className="btn-primary p-2.5 rounded-xl text-white">
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* Report Modal */}
      {reportModalMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-dark-900 border border-dark-700 p-5 rounded-2xl max-w-xs w-full space-y-4">
            <h4 className="text-sm font-bold text-white">Report message?</h4>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleReportMessage(reportModalMessage)}
                className="btn-primary flex-1 py-2 rounded-xl text-xs font-bold"
              >
                Report
              </button>
              <button
                onClick={() => setReportModalMessage(null)}
                className="btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoungeChatPanel;
