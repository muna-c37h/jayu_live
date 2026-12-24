import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  ShieldCheck,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PrivacyShield from '../components/PrivacyShield';
import { SOCKET_URL } from '../services/config';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

export const VideoCallRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [callState, setCallState] = useState('consent');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const [bookingInfo, setBookingInfo] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(15 * 60);
  const [timerActive, setTimerActive] = useState(false);
  const [endReason, setEndReason] = useState('');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);

  const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host');

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const res = await api.get(`/bookings/${roomId}`);
        if (res.data.success) {
          const b = res.data.data;
          setBookingInfo(b);
          if (b.durationMinutes) setRemainingSeconds(b.durationMinutes * 60);
        }
      } catch (err) {}
    };
    fetchBooking();
  }, [roomId]);

  useEffect(() => {
    let interval = null;
    if (timerActive && remainingSeconds > 0) {
      interval = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleEndCall('Session time ended.');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, remainingSeconds]);

  const handleStartSession = async () => {
    setCallState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
      socketRef.current = socket;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
          setCallState('connected');
          setTimerActive(true);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('video:ice-candidate', { roomId, candidate: event.candidate });
        }
      };

      socket.emit('video:join-room', { roomId, user });

      socket.on('video:joined', (data) => {
        if (data.durationMinutes) setRemainingSeconds(data.durationMinutes * 60);
      });

      socket.on('video:user-connected', async () => {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('video:offer', { roomId, sdp: offer });
        } catch (err) {}
      });

      socket.on('video:offer', async ({ sdp }) => {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('video:answer', { roomId, sdp: answer });
          setCallState('connected');
          setTimerActive(true);
        } catch (err) {}
      });

      socket.on('video:answer', async ({ sdp }) => {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          setCallState('connected');
          setTimerActive(true);
        } catch (err) {}
      });

      socket.on('video:ice-candidate', async ({ candidate }) => {
        try {
          if (candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {}
      });

      socket.on('video:call-ended', ({ reason }) => {
        handleEndCall(reason || 'Session ended.');
      });
    } catch (err) {
      alert('Allow camera & mic permissions to join.');
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  const handleEndCall = async (reason = 'Session ended') => {
    setEndReason(reason);
    setCallState('ended');
    setTimerActive(false);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (socketRef.current) {
      socketRef.current.emit('video:end-call', { roomId, reason });
      socketRef.current.disconnect();
    }
    try {
      await api.post(`/bookings/${roomId}/end-call`);
    } catch (e) {}
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-[calc(100dvh-130px)] bg-dark-950 flex flex-col justify-between p-3.5">
      {/* CONSENT */}
      {callState === 'consent' && (
        <div className="my-auto glass-card p-5 rounded-2xl border border-dark-750 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-brand-pink/20 text-brand-pink border border-brand-pink/40 flex items-center justify-center mx-auto">
            <Video className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-black text-white">Join Private Call</h2>
            <p className="text-xs text-brand-pink font-mono font-bold">
              {bookingInfo?.bookingId || roomId} • {bookingInfo?.durationMinutes || 15} Min
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-850 border border-dark-750 text-xs text-left space-y-1.5 text-slate-300">
            <div className="flex items-center space-x-2 text-white font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Private & Encrypted</span>
            </div>
            <p className="text-[11px] text-slate-400">• Both must consent to join</p>
            <p className="text-[11px] text-slate-400">• Auto-ends at 00:00</p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={handleStartSession}
              className="w-full btn-primary py-3.5 rounded-xl font-bold text-sm flex items-center justify-center space-x-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Join Call</span>
            </button>

            <button
              onClick={() => navigate('/dashboard')}
              className="w-full btn-secondary py-2.5 rounded-xl text-xs font-semibold"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE CALL */}
      {(callState === 'connecting' || callState === 'connected') && (
        <PrivacyShield isCalling={true}>
          <div className="flex flex-col space-y-3">
            {/* Top Bar */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-dark-900 border border-dark-750">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-bold text-white">
                  {callState === 'connected' ? 'Live' : 'Connecting...'}
                </span>
              </div>

              <div
                className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg font-mono font-bold text-xs border ${
                  remainingSeconds < 60
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                    : 'bg-dark-850 text-white border-dark-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-brand-pink" />
                <span>{formatTime(remainingSeconds)}</span>
              </div>
            </div>

            {/* Video Stage */}
            <div className="relative rounded-2xl overflow-hidden bg-dark-900 border border-dark-800 h-[56dvh]">
              <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />

              {callState === 'connecting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2.5 bg-dark-950/85 text-center p-4">
                  <div className="w-10 h-10 rounded-full border-4 border-brand-pink border-t-transparent animate-spin" />
                  <p className="text-sm font-bold text-white">Ringing...</p>
                  <p className="text-xs text-slate-400">
                    Waiting for {isModel ? 'client' : 'Jayu'}
                  </p>
                </div>
              )}

              {/* Local PiP */}
              <div className="absolute bottom-3 right-3 w-24 aspect-[3/4] rounded-xl overflow-hidden border-2 border-brand-purple/60 bg-black z-20">
                <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center space-x-4 py-2.5 bg-dark-900 rounded-2xl border border-dark-750">
              <button
                onClick={toggleAudio}
                className={`p-3.5 rounded-full ${
                  isMuted ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-dark-800 text-white'
                }`}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                onClick={toggleVideo}
                className={`p-3.5 rounded-full ${
                  isVideoOff ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-dark-800 text-white'
                }`}
              >
                {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>

              <button
                onClick={() => handleEndCall('Call ended')}
                className="px-6 py-3.5 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center space-x-1.5"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End</span>
              </button>
            </div>
          </div>
        </PrivacyShield>
      )}

      {/* ENDED */}
      {callState === 'ended' && (
        <div className="my-auto glass-card p-6 rounded-2xl border border-dark-750 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-brand-purple/20 text-brand-purpleLight border border-brand-purple/40 flex items-center justify-center mx-auto">
            <CheckCircle className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">Call Ended</h2>
            <p className="text-xs text-slate-400">{endReason || 'Completed'}</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => navigate(isModel ? '/host' : '/dashboard')}
              className="btn-primary py-3 rounded-xl text-xs font-bold"
            >
              Dashboard
            </button>
            <button
              onClick={() => navigate('/book')}
              className="btn-secondary py-3 rounded-xl text-xs font-semibold"
            >
              Book Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoCallRoom;
