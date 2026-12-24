import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Radio,
  Clock,
  Users,
  Coins,
  Crown,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const LiveChatDirectory = () => {
  const { user, walletBalance, subscription, openUpiModal } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await api.get('/live-rooms');
        if (res.data.success) {
          setRooms(res.data.data);
        }
      } catch (e) {
        console.warn('Failed to load live rooms:', e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, []);

  const handleJoinRoom = async (room) => {
    if (!user) {
      navigate('/login?redirect=/live-saloon');
      return;
    }

    // Check if free for subscription
    const isFree =
      subscription &&
      (room.isFreeForMembers?.includes(subscription.slug?.toLowerCase()) ||
        subscription.slug?.toLowerCase() === 'gold');

    if (isFree) {
      navigate(`/live-saloon/${room.roomId}`);
      return;
    }

    // Check wallet balance
    if (walletBalance < room.ticketPriceCredits) {
      openUpiModal({
        amount: 299,
        credits: room.ticketPriceCredits,
        purpose: 'live_ticket',
        purposeRefId: room.roomId,
      });
      return;
    }

    try {
      const res = await api.post(`/live-rooms/${room.roomId}/join`);
      if (res.data.success) {
        navigate(`/live-saloon/${room.roomId}`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to enter saloon.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold bg-cowboy-rose/20 text-cowboy-rose border border-cowboy-rose/40 uppercase">
          <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
          <span>Real-Time Western Live Saloon</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Sierra Rose Live Hangouts
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand max-w-xl mx-auto">
          Pour a glass, listen to acoustic country classics, send live tips, and banter with fellow admirers. Free entry for VIP Gold & Silver members.
        </p>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {rooms.map((room) => {
          const isLive = room.status === 'live';
          const isGoldFree = room.isFreeForMembers?.includes('gold');

          return (
            <div
              key={room._id}
              className={`western-card rounded-2xl overflow-hidden border transition flex flex-col justify-between ${
                isLive ? 'border-cowboy-gold/60 shadow-glow-gold' : 'border-cowboy-beige/20'
              }`}
            >
              {/* Cover Image & Badges */}
              <div className="relative h-60 w-full overflow-hidden">
                <img
                  src={room.coverImage}
                  alt={room.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cowboy-dark via-cowboy-dark/30 to-transparent" />

                <div className="absolute top-4 left-4 flex items-center space-x-2">
                  {isLive ? (
                    <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-1 shadow-lg animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-white" />
                      <span>LIVE NOW</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-cowboy-brown/80 text-cowboy-sand text-xs font-bold uppercase border border-cowboy-beige/30 flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>Upcoming</span>
                    </span>
                  )}
                </div>

                <div className="absolute top-4 right-4 flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-black/60 text-xs font-bold text-cowboy-cream backdrop-blur-md">
                  <Users className="w-3.5 h-3.5 text-cowboy-gold" />
                  <span>{room.activeParticipantsCount || 42} in Saloon</span>
                </div>

                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-xl font-serif font-bold text-cowboy-cream">
                    {room.title}
                  </h3>
                </div>
              </div>

              {/* Room Details */}
              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <p className="text-xs text-cowboy-sand leading-relaxed">
                  {room.description}
                </p>

                <div className="pt-2 border-t border-cowboy-brown/60 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="text-[11px] text-cowboy-sand">Ticket Price:</span>
                    <div className="font-bold text-cowboy-gold text-sm">
                      {room.ticketPriceCredits} Credits <span className="text-[11px] text-cowboy-sand font-normal">(₹299 via UPI)</span>
                    </div>
                  </div>

                  {isGoldFree && (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-cowboy-gold/20 text-cowboy-gold border border-cowboy-gold/40 text-[11px] font-bold">
                      <Crown className="w-3 h-3" />
                      <span>FREE with VIP</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleJoinRoom(room)}
                  className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition ${
                    isLive ? 'gold-button shadow-lg' : 'rose-button'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  <span>{isLive ? 'Enter Live Saloon Now' : 'Reserve Entry Pass'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LiveChatDirectory;
