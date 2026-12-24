import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Volume2,
  Trash2,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import PrivacyShield from './PrivacyShield';
import { SOCKET_URL } from '../services/config';

const getIceServers = () => {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ];
  if (import.meta.env.VITE_TURN_URL) {
    iceServers.push({
      urls: import.meta.env.VITE_TURN_URL,
      username: import.meta.env.VITE_TURN_USERNAME || undefined,
      credential: import.meta.env.VITE_TURN_CREDENTIAL || undefined,
    });
  }
  return { iceServers };
};

const RemoteMediaElement = ({ stream, kind = 'audio', className = '', onAudioBlocked }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !stream) return;
    el.srcObject = stream;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (err && err.name === 'NotAllowedError' && onAudioBlocked) {
          onAudioBlocked();
        }
      });
    }
  }, [stream, stream?.id, onAudioBlocked]);

  if (kind === 'video') {
    // Audio for every remote peer is played once via dedicated <audio> elements to avoid echo.
    return <video ref={ref} autoPlay playsInline muted className={className} data-lounge-media="true" />;
  }
  return <audio ref={ref} autoPlay playsInline className="hidden" data-lounge-media="true" />;
};

const EMPTY_CALL_STATE = {
  isActive: false,
  type: 'vc',
  hostName: 'Jayu',
  hostId: '',
  hostSocketId: '',
  clientVideoAllowed: false,
  clientAudioAllowed: true,
  participants: [],
};

/**
 * Shared Public Lounge (Group Chat + Live WebRTC AC/VC) component.
 * Used both at /chat and as Page 3 ("Lounge") inside the Host Admin Panel.
 * Enforces admin-only picture uploads in the group chat.
 */
export const LoungeChatPanel = ({ embedded = false }) => {
  const { user } = useAuth();
  const userId = user?.id || user?._id || '';
  const isAdmin = Boolean(
    user && (user.role === 'model' || user.role === 'admin' || user.role === 'host')
  );

  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [onlineCount, setOnlineCount] = useState(1);
  const [reportModalMessage, setReportModalMessage] = useState(null);
  const [reportSuccess, setReportSuccess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [hostActionToast, setHostActionToast] = useState('');
  const [callState, setCallState] = useState(EMPTY_CALL_STATE);

  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [stageExpanded, setStageExpanded] = useState(true);
  const [localStreamVersion, setLocalStreamVersion] = useState(0);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [peerStatuses, setPeerStatuses] = useState({});
  const [audioBlocked, setAudioBlocked] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map());
  const peerMetaRef = useRef(new Map());
  const remoteStreamsRef = useRef(new Map());
  const pendingIceRef = useRef(new Map());
  const userRef = useRef(user);
  const isAdminRef = useRef(isAdmin);
  const inCallRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
    isAdminRef.current = isAdmin;
  }, [user, isAdmin]);

  const showError = useCallback((msg, duration = 4000) => {
    setErrorMessage(msg);
    setTimeout(() => {
      setErrorMessage((prev) => (prev === msg ? '' : prev));
    }, duration);
  }, []);

  const showToast = useCallback((msg, duration = 4000) => {
    setHostActionToast(msg);
    setTimeout(() => {
      setHostActionToast((prev) => (prev === msg ? '' : prev));
    }, duration);
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleAudioBlocked = useCallback(() => {
    setAudioBlocked(true);
  }, []);

  const unlockRemoteAudio = useCallback(() => {
    document.querySelectorAll('[data-lounge-media="true"]').forEach((el) => {
      el.play?.().catch(() => {});
    });
    setAudioBlocked(false);
  }, []);

  const syncRemoteStreamState = useCallback((peerId) => {
    const existing = remoteStreamsRef.current.get(peerId);
    if (!existing) {
      setRemoteStreams((prev) => {
        if (!(peerId in prev)) return prev;
        const copy = { ...prev };
        delete copy[peerId];
        return copy;
      });
      return;
    }
    const fresh = new MediaStream(existing.getTracks());
    setRemoteStreams((prev) => ({ ...prev, [peerId]: fresh }));
  }, []);

  const closePeer = useCallback(
    (peerId) => {
      const pc = peersRef.current.get(peerId);
      if (pc) {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        try {
          pc.close();
        } catch (e) {}
        peersRef.current.delete(peerId);
      }
      peerMetaRef.current.delete(peerId);
      pendingIceRef.current.delete(peerId);
      remoteStreamsRef.current.delete(peerId);
      syncRemoteStreamState(peerId);
      setPeerStatuses((prev) => {
        if (!(peerId in prev)) return prev;
        const copy = { ...prev };
        delete copy[peerId];
        return copy;
      });
    },
    [syncRemoteStreamState]
  );

  const cleanupCallMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    Array.from(peersRef.current.keys()).forEach((peerId) => closePeer(peerId));
    remoteStreamsRef.current.clear();
    pendingIceRef.current.clear();
    setRemoteStreams({});
    setPeerStatuses({});
    setAudioBlocked(false);
    setLocalStreamVersion((v) => v + 1);
    inCallRef.current = false;
    setInCall(false);
    setCameraOn(false);
    setMicOn(false);
  }, [closePeer]);

  const attachLocalTracks = useCallback((pc) => {
    const stream = localStreamRef.current;
    const audioTrack = stream?.getAudioTracks().find((t) => t.readyState === 'live') || null;
    const videoTrack = stream?.getVideoTracks().find((t) => t.readyState === 'live') || null;

    if (audioTrack) {
      pc.addTrack(audioTrack, stream);
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    if (videoTrack) {
      pc.addTrack(videoTrack, stream);
    } else {
      pc.addTransceiver('video', { direction: 'recvonly' });
    }
  }, []);

  const ensurePeerConnection = useCallback(
    (peerId) => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(getIceServers());
      peersRef.current.set(peerId, pc);
      peerMetaRef.current.set(peerId, { makingOffer: false, ignoreOffer: false });

      attachLocalTracks(pc);

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          socketRef.current.emit('lounge:signal', {
            targetSocketId: peerId,
            signal: { candidate: event.candidate },
          });
        }
      };

      pc.ontrack = (event) => {
        let remoteStream = remoteStreamsRef.current.get(peerId);
        if (!remoteStream) {
          remoteStream = new MediaStream();
          remoteStreamsRef.current.set(peerId, remoteStream);
        }
        const incomingTracks =
          event.streams && event.streams[0] ? event.streams[0].getTracks() : [event.track];
        incomingTracks.forEach((track) => {
          if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
            remoteStream.addTrack(track);
          }
        });
        syncRemoteStreamState(peerId);
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setPeerStatuses((prev) => ({ ...prev, [peerId]: state }));
        if (state === 'failed') {
          showError('Call connection failed on this network. Try switching Wi-Fi/mobile data.');
        }
      };

      return pc;
    },
    [attachLocalTracks, showError, syncRemoteStreamState]
  );

  const flushPendingIce = useCallback(async (peerId, pc) => {
    const queue = pendingIceRef.current.get(peerId);
    if (!queue || queue.length === 0) return;
    pendingIceRef.current.delete(peerId);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {}
    }
  }, []);

  const sendOfferToPeer = useCallback(
    async (peerId) => {
      const socket = socketRef.current;
      if (!socket) return;
      const pc = ensurePeerConnection(peerId);
      const meta = peerMetaRef.current.get(peerId) || { makingOffer: false, ignoreOffer: false };
      try {
        meta.makingOffer = true;
        peerMetaRef.current.set(peerId, meta);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('lounge:signal', {
          targetSocketId: peerId,
          signal: { description: pc.localDescription },
        });
      } catch (err) {
        console.error('[Lounge Offer Error]', err);
      } finally {
        meta.makingOffer = false;
        peerMetaRef.current.set(peerId, meta);
      }
    },
    [ensurePeerConnection]
  );

  const syncLocalTrackToPeers = useCallback(
    async (kind, track, shouldRenegotiate = false) => {
      const entries = Array.from(peersRef.current.entries());
      for (const [peerId, pc] of entries) {
        try {
          const transceiver = pc
            .getTransceivers()
            .find((t) => t.receiver?.track?.kind === kind || t.sender?.track?.kind === kind);
          if (transceiver) {
            await transceiver.sender.replaceTrack(track || null);
            if (track && transceiver.direction !== 'sendrecv') {
              transceiver.direction = 'sendrecv';
            } else if (!track && transceiver.direction === 'sendrecv') {
              transceiver.direction = 'recvonly';
            }
          } else if (track) {
            const stream = localStreamRef.current || new MediaStream([track]);
            pc.addTrack(track, stream);
          }
          if (shouldRenegotiate) {
            await sendOfferToPeer(peerId);
          }
        } catch (err) {
          console.error('[Lounge Sync Track Error]', err);
        }
      }
    },
    [sendOfferToPeer]
  );

  const stopLocalVideoTracks = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current.removeTrack(t);
      });
    }
    setLocalStreamVersion((v) => v + 1);
    syncLocalTrackToPeers('video', null, false);
  }, [syncLocalTrackToPeers]);

  // Keep local video element synced with active camera stream
  useEffect(() => {
    if (localVideoRef.current) {
      const videoTrack = localStreamRef.current?.getVideoTracks().find((t) => t.readyState === 'live');
      localVideoRef.current.srcObject = cameraOn && videoTrack ? localStreamRef.current : null;
      if (cameraOn && videoTrack) {
        localVideoRef.current.play?.().catch(() => {});
      }
    }
  }, [callState.isActive, callState.type, stageExpanded, cameraOn, localStreamVersion, inCall]);

  useEffect(() => {
    if (!userId) return;

    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    const joinChat = () => {
      socket.emit('public-chat:join', { user: userRef.current });
    };

    if (socket.connected) {
      joinChat();
    }
    socket.on('connect', joinChat);

    socket.on('public-chat:online-count', ({ count }) => setOnlineCount(count));

    socket.on('public-chat:history', ({ messages: history }) => {
      const clean = (history || []).filter(
        (m) => m.senderRole !== 'system' && m.senderName !== 'SYSTEM'
      );
      setMessages(clean);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('public-chat:new-message', (msg) => {
      if (msg.senderRole === 'system' || msg.senderName === 'SYSTEM') return;
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 100);
    });

    socket.on('public-chat:message-deleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    });

    socket.on('public-chat:call-state', (state) => {
      const nextState = state || EMPTY_CALL_STATE;
      setCallState(nextState);

      const myParticipant = nextState.participants?.find(
        (p) => p.id === userId || p.socketId === socket.id
      );

      if (myParticipant && !isAdminRef.current) {
        if (myParticipant.isMutedByHost) {
          setMicOn(false);
          localStreamRef.current?.getAudioTracks().forEach((t) => {
            t.enabled = false;
          });
        }
        if (!myParticipant.canVideo && !nextState.clientVideoAllowed) {
          setCameraOn(false);
          stopLocalVideoTracks();
        }
      }
    });

    socket.on('lounge:peer-joined', async ({ socketId: newPeerId }) => {
      if (!inCallRef.current || !newPeerId || newPeerId === socket.id) return;
      ensurePeerConnection(newPeerId);
      await sendOfferToPeer(newPeerId);
    });

    socket.on('lounge:signal', async ({ senderSocketId, signal }) => {
      if (!inCallRef.current || !senderSocketId || !signal) return;
      const pc = ensurePeerConnection(senderSocketId);
      const meta = peerMetaRef.current.get(senderSocketId) || {
        makingOffer: false,
        ignoreOffer: false,
      };
      const polite = socket.id < senderSocketId;

      try {
        if (signal.description) {
          const description = signal.description;
          const offerCollision =
            description.type === 'offer' && (meta.makingOffer || pc.signalingState !== 'stable');
          meta.ignoreOffer = !polite && offerCollision;
          peerMetaRef.current.set(senderSocketId, meta);
          if (meta.ignoreOffer) return;

          await pc.setRemoteDescription(new RTCSessionDescription(description));
          await flushPendingIce(senderSocketId, pc);

          if (description.type === 'offer') {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('lounge:signal', {
              targetSocketId: senderSocketId,
              signal: { description: pc.localDescription },
            });
          }
        } else if (signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } catch (err) {
              if (!meta.ignoreOffer) console.warn('[ICE Add Error]', err.message);
            }
          } else {
            const queue = pendingIceRef.current.get(senderSocketId) || [];
            queue.push(signal.candidate);
            pendingIceRef.current.set(senderSocketId, queue);
          }
        }
      } catch (err) {
        console.error('[Lounge Signal Error]', err);
      }
    });

    socket.on('lounge:peer-left', ({ socketId: leftId }) => {
      if (leftId) closePeer(leftId);
    });

    socket.on('lounge:call-ended', () => {
      cleanupCallMedia();
    });

    socket.on('public-chat:host-action-target', ({ action, message }) => {
      showToast(message);
      if (action === 'mute') {
        localStreamRef.current?.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
        setMicOn(false);
      } else if (action === 'unmute') {
        const audioTrack = localStreamRef.current?.getAudioTracks().find((t) => t.readyState === 'live');
        if (audioTrack) {
          audioTrack.enabled = true;
          setMicOn(true);
        } else {
          showToast('Jayu unmuted you — tap Mic On to speak.');
        }
      } else if (action === 'disable-video') {
        stopLocalVideoTracks();
        setCameraOn(false);
      } else if (action === 'kick') {
        cleanupCallMedia();
      }
    });

    socket.on('public-chat:error', ({ message }) => {
      showError(message);
    });

    socket.on('public-chat:report-acknowledged', ({ message }) => {
      setReportSuccess(message);
      setTimeout(() => setReportSuccess(''), 3000);
    });

    return () => {
      cleanupCallMedia();
      socket.disconnect();
    };
  }, [
    userId,
    cleanupCallMedia,
    closePeer,
    ensurePeerConnection,
    flushPendingIce,
    scrollToBottom,
    sendOfferToPeer,
    showError,
    showToast,
    stopLocalVideoTracks,
  ]);

  const acquireMediaStream = async ({ wantVideo, wantAudio = true }) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera/Mic not supported on this browser or insecure connection.');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: wantAudio, video: wantVideo });
    } catch (err) {
      if (wantVideo && wantAudio) {
        // Fallback to audio-only if camera permission fails or camera is busy
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        showError('Camera unavailable — started with audio only.');
        return audioOnly;
      }
      throw err;
    }
  };

  const handleStartLoungeCall = async (type) => {
    if (!isAdmin) return;
    let stream = null;
    try {
      stream = await acquireMediaStream({ wantVideo: type === 'vc', wantAudio: true });
    } catch (err) {
      showError(
        err?.message?.includes('denied') || err?.name === 'NotAllowedError'
          ? 'Please allow microphone/camera permission in your browser to go live.'
          : err?.message || 'Could not access microphone/camera.'
      );
    }

    localStreamRef.current = stream;
    const hasAudio = Boolean(stream?.getAudioTracks().some((t) => t.readyState === 'live'));
    const hasVideo = Boolean(stream?.getVideoTracks().some((t) => t.readyState === 'live'));

    inCallRef.current = true;
    setInCall(true);
    setMicOn(hasAudio);
    setCameraOn(hasVideo);
    setStageExpanded(true);
    setLocalStreamVersion((v) => v + 1);

    socketRef.current?.emit('public-chat:start-call', {
      type,
      user: userRef.current,
      micOn: hasAudio,
      cameraOn: hasVideo,
    });
  };

  const handleJoinLoungeCall = async () => {
    const wantsVideo = isAdmin ? callState.type === 'vc' : Boolean(callState.clientVideoAllowed);
    let stream = null;
    try {
      stream = await acquireMediaStream({ wantVideo, wantAudio: true });
    } catch (err) {
      showError('Mic permission blocked — joined in listen-only mode.');
    }

    localStreamRef.current = stream;
    const hasAudio = Boolean(stream?.getAudioTracks().some((t) => t.readyState === 'live'));
    const hasVideo = Boolean(stream?.getVideoTracks().some((t) => t.readyState === 'live'));

    inCallRef.current = true;
    setInCall(true);
    setStageExpanded(true);
    setMicOn(hasAudio);
    setCameraOn(hasVideo);
    setLocalStreamVersion((v) => v + 1);

    socketRef.current?.emit('public-chat:join-call', {
      user: userRef.current,
      cameraOn: hasVideo,
      micOn: hasAudio,
    });
  };

  const handleLeaveLoungeCall = () => {
    cleanupCallMedia();
    socketRef.current?.emit('public-chat:leave-call', { user: userRef.current });
  };

  const handleEndLoungeCall = () => {
    if (!isAdmin) return;
    cleanupCallMedia();
    socketRef.current?.emit('public-chat:end-call', { user: userRef.current });
  };

  const toggleMic = async () => {
    const myParticipant = callState.participants.find(
      (p) => p.id === userId || p.socketId === socketRef.current?.id
    );
    if (!isAdmin && myParticipant?.isMutedByHost) {
      showError('You are muted by Jayu.');
      return;
    }

    const next = !micOn;
    if (next) {
      let audioTrack = localStreamRef.current?.getAudioTracks().find((t) => t.readyState === 'live');
      if (audioTrack) {
        audioTrack.enabled = true;
      } else {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          audioTrack = audioStream.getAudioTracks()[0];
          if (!localStreamRef.current) {
            localStreamRef.current = new MediaStream([audioTrack]);
          } else {
            localStreamRef.current.addTrack(audioTrack);
          }
          setLocalStreamVersion((v) => v + 1);
          await syncLocalTrackToPeers('audio', audioTrack, true);
        } catch (err) {
          showError('Please allow microphone access in your browser.');
          return;
        }
      }
    } else if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
    }

    setMicOn(next);
    socketRef.current?.emit('public-chat:toggle-media', {
      micOn: next,
      cameraOn,
      user: userRef.current,
    });
  };

  const toggleCamera = async () => {
    const myParticipant = callState.participants.find(
      (p) => p.id === userId || p.socketId === socketRef.current?.id
    );
    const canOpenVc = isAdmin || myParticipant?.canVideo || callState.clientVideoAllowed;
    if (!canOpenVc) {
      showError('VC is locked by Jayu.');
      return;
    }

    const next = !cameraOn;
    if (next) {
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        const videoTrack = videoStream.getVideoTracks()[0];
        if (!localStreamRef.current) {
          localStreamRef.current = new MediaStream([videoTrack]);
        } else {
          localStreamRef.current.getVideoTracks().forEach((t) => {
            t.stop();
            localStreamRef.current.removeTrack(t);
          });
          localStreamRef.current.addTrack(videoTrack);
        }
        setCameraOn(true);
        setLocalStreamVersion((v) => v + 1);
        await syncLocalTrackToPeers('video', videoTrack, true);
      } catch (err) {
        showError('Please allow camera access in your browser.');
        return;
      }
    } else {
      stopLocalVideoTracks();
      setCameraOn(false);
    }

    socketRef.current?.emit('public-chat:toggle-media', {
      micOn,
      cameraOn: next,
      user: userRef.current,
    });
  };

  const handleHostControl = (targetUserId, targetSocketId, action) => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-participant-control', {
      targetUserId,
      targetSocketId,
      action,
      user: userRef.current,
    });
  };

  const handleHostMuteAll = () => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-mute-all', { user: userRef.current });
  };

  const handleHostToggleClientVideo = () => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:host-toggle-client-video', {
      allowed: !callState.clientVideoAllowed,
      user: userRef.current,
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
      user: userRef.current,
    });
    setInputMessage('');
    setImagePreview('');
  };

  const handleDeleteMessage = (messageId) => {
    if (!isAdmin) return;
    socketRef.current?.emit('public-chat:delete-message', { messageId, user: userRef.current });
  };

  const handleReportMessage = (msgId) => {
    socketRef.current?.emit('public-chat:report-message', {
      messageId: msgId,
      reason: 'Flagged',
      user: userRef.current,
    });
    setReportModalMessage(null);
  };

  const mySocketId = socketRef.current?.id;
  const hostParticipant = callState.participants.find(
    (p) => p.role === 'model' || p.role === 'admin' || p.role === 'host'
  );
  const hostSocketId = hostParticipant?.socketId || callState.hostSocketId || '';
  const hostRemoteStream = hostSocketId ? remoteStreams[hostSocketId] : null;
  const hostHasLiveRemoteVideo = Boolean(
    hostParticipant?.cameraOn &&
      hostRemoteStream?.getVideoTracks().some((t) => t.readyState === 'live')
  );
  const hostConnStatus = hostSocketId ? peerStatuses[hostSocketId] : '';

  const clientVideoTiles = callState.participants.filter((p) => {
    const isHostP = p.role === 'model' || p.role === 'admin' || p.role === 'host';
    if (isHostP || !p.cameraOn) return false;
    if (p.socketId === mySocketId) return false;
    const s = remoteStreams[p.socketId];
    return Boolean(s?.getVideoTracks().some((t) => t.readyState === 'live'));
  });

  const remoteAudioEntries = Object.entries(remoteStreams).filter(
    ([peerId]) => peerId !== mySocketId
  );

  return (
    <div
      className={`${
        embedded ? 'h-[calc(100dvh-245px)] min-h-[430px]' : 'px-3 py-3 h-[calc(100dvh-130px)]'
      } flex flex-col no-capture`}
    >
      {/* Hidden live audio playback for all connected peers (AC & VC) */}
      {inCall &&
        remoteAudioEntries.map(([peerId, stream]) =>
          stream.getAudioTracks().length > 0 ? (
            <RemoteMediaElement
              key={`audio-${peerId}`}
              stream={stream}
              kind="audio"
              onAudioBlocked={handleAudioBlocked}
            />
          ) : null
        )}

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

      {audioBlocked && inCall && (
        <button
          type="button"
          onClick={unlockRemoteAudio}
          className="mb-2 w-full py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center space-x-1.5"
        >
          <Volume2 className="w-4 h-4" />
          <span>Tap to Enable Call Audio</span>
        </button>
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
                    isAdmin && inCall ? (
                      cameraOn ? (
                        <video
                          ref={localVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center space-y-1 text-slate-400">
                          <VideoOff className="w-8 h-8" />
                          <span className="text-xs font-semibold">Camera Off</span>
                        </div>
                      )
                    ) : !inCall ? (
                      <div className="flex flex-col items-center space-y-2 text-center px-4">
                        <img
                          src={
                            hostParticipant?.avatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
                          }
                          alt="Jayu"
                          className="w-16 h-16 rounded-full object-cover ring-2 ring-brand-pink"
                        />
                        <span className="text-xs font-bold text-white">
                          Tap &ldquo;Join Live&rdquo; to watch &amp; hear Jayu
                        </span>
                      </div>
                    ) : hostHasLiveRemoteVideo ? (
                      <RemoteMediaElement
                        stream={hostRemoteStream}
                        kind="video"
                        className="w-full h-full object-cover"
                        onAudioBlocked={handleAudioBlocked}
                      />
                    ) : (
                      <div className="flex flex-col items-center space-y-1.5 text-center px-4">
                        <img
                          src={
                            hostParticipant?.avatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
                          }
                          alt="Jayu"
                          className="w-14 h-14 rounded-full object-cover ring-2 ring-brand-pink"
                        />
                        <span className="text-xs font-semibold text-slate-300">
                          {hostParticipant && !hostParticipant.cameraOn
                            ? 'Jayu camera is off'
                            : hostConnStatus === 'connected'
                            ? 'Waiting for video...'
                            : 'Connecting live video...'}
                        </span>
                      </div>
                    )
                  ) : (
                    <div className="flex flex-col items-center space-y-1.5 text-center px-4">
                      <img
                        src={
                          hostParticipant?.avatar ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400'
                        }
                        alt="Jayu"
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-brand-pink"
                      />
                      <span className="text-xs font-bold text-white">Jayu Audio Live</span>
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        {!inCall
                          ? 'Tap "Join Live" to listen & talk'
                          : isAdmin
                          ? 'Broadcasting live audio'
                          : hostConnStatus === 'connected'
                          ? 'Connected'
                          : 'Connecting audio...'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Live Client Video Tiles (when host opens VC) */}
                {inCall && ((!isAdmin && cameraOn) || clientVideoTiles.length > 0) && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {!isAdmin && cameraOn && (
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-dark-950 border border-brand-purple/50">
                        <video
                          ref={localVideoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white">
                          You
                        </span>
                      </div>
                    )}
                    {clientVideoTiles.map((p) => (
                      <div
                        key={p.socketId}
                        className="relative aspect-[4/3] rounded-lg overflow-hidden bg-dark-950 border border-dark-700"
                      >
                        <RemoteMediaElement
                          stream={remoteStreams[p.socketId]}
                          kind="video"
                          className="w-full h-full object-cover"
                          onAudioBlocked={handleAudioBlocked}
                        />
                        <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white truncate max-w-[90%]">
                          {p.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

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
                      {callState.clientVideoAllowed ? (
                        <VideoOff className="w-3 h-3" />
                      ) : (
                        <Video className="w-3 h-3" />
                      )}
                      <span>{callState.clientVideoAllowed ? 'Lock VC' : 'Open VC'}</span>
                    </button>
                  </div>
                )}

                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {callState.participants.map((p) => {
                    const isParticipantHost =
                      p.role === 'model' || p.role === 'admin' || p.role === 'host';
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
                              onClick={() =>
                                handleHostControl(p.id, p.socketId, p.micOn ? 'mute' : 'unmute')
                              }
                              className="p-1 rounded bg-dark-800 text-slate-300"
                            >
                              {p.micOn ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleHostControl(
                                  p.id,
                                  p.socketId,
                                  p.canVideo ? 'disable-video' : 'allow-video'
                                )
                              }
                              className="p-1 rounded bg-dark-800 text-slate-300"
                            >
                              {p.canVideo ? (
                                <Video className="w-3 h-3 text-brand-pink" />
                              ) : (
                                <VideoOff className="w-3 h-3" />
                              )}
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
                        (p) => p.id === userId || p.socketId === mySocketId
                      );
                      const isMutedByHost = !isAdmin && myParticipant?.isMutedByHost;
                      const canOpenVc =
                        isAdmin || myParticipant?.canVideo || callState.clientVideoAllowed;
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
                            {micOn ? (
                              <Mic className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <MicOff className="w-3.5 h-3.5" />
                            )}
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

      {/* Messages (real user & host chat only) */}
      <div className="flex-1 glass-card p-3 rounded-2xl border border-dark-750 overflow-y-auto space-y-2.5">
        {messages.map((msg) => {
          const isSender = user && (msg.senderId === user.id || msg.senderId === user._id);
          const isJayu =
            msg.senderRole === 'model' || msg.senderRole === 'admin' || msg.senderRole === 'host';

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
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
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
