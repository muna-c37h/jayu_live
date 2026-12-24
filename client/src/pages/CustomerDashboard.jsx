import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Video,
  MessageSquare,
  Clock,
  CreditCard,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const CustomerDashboard = () => {
  const { user, openUpiModal } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [bookingsRes, paymentsRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/payments/history'),
      ]);

      if (bookingsRes.data.success) setBookings(bookingsRes.data.data);
      if (paymentsRes.data.success) setPayments(paymentsRes.data.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    const map = {
      Confirmed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      'Payment Verification': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      'Pending Payment': 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      Completed: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      Cancelled: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    };
    const cls = map[status] || 'bg-dark-750 text-slate-300 border-dark-700';
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${cls}`}>
        {status === 'Payment Verification' ? 'Verifying' : status}
      </span>
    );
  };

  return (
    <div className="px-3.5 py-4 space-y-5">
      {/* Profile Strip */}
      <div className="glass-card p-3.5 rounded-2xl border border-dark-750 space-y-3">
        <div className="flex items-center space-x-3">
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300'}
            alt={user?.name}
            className="w-12 h-12 rounded-xl object-cover ring-2 ring-brand-purple/50"
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-black text-white truncate">{user?.name}</h1>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/book"
            className="btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Book New</span>
          </Link>
          <Link
            to="/private-chat"
            className="btn-secondary py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5 text-brand-pink" />
            <span>Message Jazz</span>
          </Link>
        </div>
      </div>

      {/* Bookings */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">My Bookings</h2>
          <button
            onClick={fetchDashboardData}
            className="text-xs text-brand-purpleLight flex items-center space-x-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8 text-slate-400 text-xs">Loading...</div>
        ) : bookings.length === 0 ? (
          <div className="glass-card p-6 rounded-2xl border border-dark-750 text-center space-y-3">
            <Clock className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-white">No bookings yet</p>
            <Link to="/book" className="btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-block">
              Book Now
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b._id} className="glass-card p-4 rounded-2xl border border-dark-750 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-brand-pink">{b.bookingId}</span>
                    <h4 className="text-sm font-bold text-white">{b.serviceName}</h4>
                  </div>
                  {getStatusBadge(b.bookingStatus)}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs py-2 border-y border-dark-750/60">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Time</span>
                    <span className="text-white font-semibold">{b.durationMinutes}m</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Amount</span>
                    <span className="text-white font-mono font-bold">₹{b.priceAmount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Date</span>
                    <span className="text-white text-[11px]">
                      {new Date(b.scheduledDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>

                {b.bookingStatus === 'Confirmed' && (
                  <Link
                    to={`/video-room/${b.meetingRoomId}`}
                    className="w-full btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
                  >
                    <Video className="w-4 h-4" />
                    <span>Join Call</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}

                {b.bookingStatus === 'Payment Verification' && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 text-center">
                    Waiting for Jazz verification
                  </div>
                )}

                {b.bookingStatus === 'Pending Payment' && (
                  <button
                    onClick={() => openUpiModal({ amount: b.priceAmount, bookingId: b.bookingId })}
                    className="w-full btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Pay ₹{b.priceAmount}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment History (Mobile Cards) */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-white">Payments</h2>
        {payments.length === 0 ? (
          <div className="p-4 rounded-xl bg-dark-850 border border-dark-750 text-center text-xs text-slate-500">
            No payments yet
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p._id}
                className="p-3 rounded-xl bg-dark-850 border border-dark-750 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-white block">{p.serviceName}</span>
                  <span className="text-[10px] font-mono text-slate-400">UTR: {p.utrNumber}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-white block">₹{p.amount}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      p.status === 'captured' || p.status === 'approved'
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {p.status === 'captured' ? 'Verified' : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;
