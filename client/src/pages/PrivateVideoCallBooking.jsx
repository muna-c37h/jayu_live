import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Video,
  Clock,
  Calendar,
  ShieldCheck,
  Check,
  Coins,
  QrCode,
  AlertCircle,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const PrivateVideoCallBooking = () => {
  const { user, walletBalance, openUpiModal, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialDuration = Number(searchParams.get('duration')) || 15;
  const [durationMinutes, setDurationMinutes] = useState(initialDuration);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSlot, setSelectedSlot] = useState('20:00');
  const [customerNotes, setCustomerNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successBooking, setSuccessBooking] = useState(null);

  const durationOptions = [
    { minutes: 5, price: 499, credits: 25, label: '5 Mins', desc: 'Quick greeting & banter' },
    { minutes: 10, price: 899, credits: 45, label: '10 Mins', desc: 'Relaxed catch-up' },
    { minutes: 15, price: 1299, credits: 65, label: '15 Mins', desc: 'Deep conversation', isPopular: true },
    { minutes: 30, price: 2399, credits: 120, label: '30 Mins', desc: 'Campfire stories & laughs' },
    { minutes: 60, price: 4399, credits: 220, label: '60 Mins', desc: 'Ultimate private saloon VIP' },
  ];

  const currentDurationInfo = durationOptions.find((d) => d.minutes === durationMinutes) || durationOptions[2];

  // Available Time Slots for Sierra
  const timeSlots = [
    '14:00', '15:00', '16:30', '18:00', '19:00', '20:00', '20:45', '21:30', '22:15', '23:00'
  ];

  // 7-day upcoming date buttons
  const dateOptions = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dateOptions.push({
      dateStr: d.toISOString().split('T')[0],
      dayName: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }

  const handleConfirmBooking = async () => {
    setErrorMessage('');

    if (!user) {
      navigate('/login?redirect=/video-calls');
      return;
    }

    if (walletBalance < currentDurationInfo.credits) {
      // Trigger direct UPI modal pre-configured for this booking's amount!
      openUpiModal({
        amount: currentDurationInfo.price,
        credits: currentDurationInfo.credits,
        purpose: 'booking',
      });
      return;
    }

    setBookingLoading(true);
    try {
      const res = await api.post('/bookings', {
        durationMinutes,
        scheduledDate: selectedDate,
        startTime: selectedSlot,
        customerNotes,
      });

      if (res.data.success) {
        setSuccessBooking(res.data.data);
        refreshUser();
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#D5B99A', '#C59B27', '#B87980'],
        });
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to book slot. Please try another slot.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Page Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold bg-cowboy-rose/20 text-cowboy-rose border border-cowboy-rose/40 uppercase">
          <Video className="w-3.5 h-3.5" />
          <span>Private 1-on-1 WebRTC Video Session</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Schedule Your Call with Sierra Rose
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand max-w-xl mx-auto">
          Choose duration, pick an available slot, and confirm securely. Pay using wallet credits or direct UPI.
        </p>
      </div>

      {successBooking ? (
        /* Confirmation Screen */
        <div className="western-card p-8 sm:p-12 rounded-3xl border-cowboy-gold text-center space-y-6 max-w-2xl mx-auto shadow-2xl">
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
            <Check className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-cowboy-gold uppercase tracking-widest">
              Booking ID: {successBooking.bookingId}
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-cowboy-cream">
              Your Video Session is Confirmed!
            </h2>
            <p className="text-xs text-cowboy-sand">
              A confirmation email has been dispatched. You can join your private room right when the session begins.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-cowboy-dark/80 border border-cowboy-beige/20 text-left space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-cowboy-brown/60">
              <span className="text-cowboy-sand">Date & Time:</span>
              <strong className="text-cowboy-cream">{new Date(successBooking.scheduledDate).toLocaleDateString()} at {successBooking.startTime}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-cowboy-brown/60">
              <span className="text-cowboy-sand">Duration:</span>
              <strong className="text-cowboy-cream">{successBooking.durationMinutes} Minutes</strong>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-cowboy-sand">Host:</span>
              <strong className="text-cowboy-gold">Sierra Rose (Live)</strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <button
              onClick={() => navigate(`/video-room/${successBooking.meetingRoomId}`)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl rose-button font-bold text-xs flex items-center justify-center space-x-2 shadow-lg"
            >
              <Video className="w-4 h-4" />
              <span>Enter Video Call Room</span>
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cowboy-brown/50 hover:bg-cowboy-brown text-cowboy-cream border border-cowboy-beige/30 font-bold text-xs"
            >
              View in Dashboard
            </button>
          </div>
        </div>
      ) : (
        /* Booking Flow */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Form Steps */}
          <div className="lg:col-span-2 space-y-8">
            {/* Step 1: Duration */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-cowboy-gold flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Step 1: Select Call Duration</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {durationOptions.map((opt) => {
                  const isSelected = durationMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setDurationMinutes(opt.minutes)}
                      className={`p-3.5 rounded-xl border text-left transition relative ${
                        isSelected
                          ? 'bg-cowboy-rose/20 border-cowboy-rose shadow-glow-rose text-white'
                          : 'western-card border-cowboy-beige/20 text-cowboy-cream hover:border-cowboy-beige/40'
                      }`}
                    >
                      {opt.isPopular && (
                        <span className="absolute -top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-cowboy-rose text-white">
                          POPULAR
                        </span>
                      )}
                      <div className="text-sm font-bold font-serif">{opt.label}</div>
                      <div className="text-xs font-semibold text-cowboy-gold mt-1">₹{opt.price}</div>
                      <div className="text-[10px] text-cowboy-sand font-mono">({opt.credits} Credits)</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Date Selection */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-cowboy-gold flex items-center space-x-2">
                <Calendar className="w-4 h-4" />
                <span>Step 2: Choose Date</span>
              </h3>
              <div className="flex items-center space-x-2 overflow-x-auto pb-2">
                {dateOptions.map((opt) => {
                  const isSelected = selectedDate === opt.dateStr;
                  return (
                    <button
                      key={opt.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(opt.dateStr)}
                      className={`px-4 py-3 rounded-xl border text-center flex-shrink-0 transition min-w-[76px] ${
                        isSelected
                          ? 'bg-cowboy-gold/20 border-cowboy-gold text-cowboy-gold font-bold shadow-glow-gold'
                          : 'western-card border-cowboy-beige/20 text-cowboy-sand hover:border-cowboy-beige/40'
                      }`}
                    >
                      <div className="text-[11px] uppercase tracking-wider font-semibold">{opt.dayName}</div>
                      <div className="text-lg font-bold font-serif text-cowboy-cream">{opt.dayNumber}</div>
                      <div className="text-[10px] text-cowboy-beige">{opt.month}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Available Time Slot */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-cowboy-gold flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span>Step 3: Select Host Time Slot (IST / MT)</span>
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {timeSlots.map((slot) => {
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        isSelected
                          ? 'bg-cowboy-gold text-cowboy-dark border-cowboy-gold shadow-md'
                          : 'bg-cowboy-deep/70 border-cowboy-beige/20 text-cowboy-cream hover:border-cowboy-beige/40'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Notes for Sierra */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-cowboy-beige">
                Message / Conversation Topic for Sierra (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Would love to hear about your rodeo competition adventures and horse breeding..."
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-cowboy-deep border border-cowboy-beige/30 text-cowboy-cream placeholder:text-cowboy-beige/40 text-xs focus:outline-none focus:border-cowboy-gold"
              />
            </div>
          </div>

          {/* Right Column: Order Summary Card */}
          <div>
            <div className="western-card p-6 rounded-2xl border-cowboy-beige/30 space-y-6 sticky top-28">
              <div className="flex items-center space-x-3 pb-4 border-b border-cowboy-brown/60">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200"
                  alt="Sierra Rose"
                  className="w-12 h-12 rounded-xl object-cover border border-cowboy-rose/50"
                />
                <div>
                  <h4 className="text-sm font-bold font-serif text-cowboy-cream">Sierra Rose</h4>
                  <div className="flex items-center space-x-1 text-[11px] text-cowboy-gold">
                    <span>★ 4.98 Host</span>
                    <span className="text-cowboy-sand">• Private Video</span>
                  </div>
                </div>
              </div>

              {/* Booking Summary Details */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-cowboy-sand">
                  <span>Duration:</span>
                  <strong className="text-cowboy-cream">{currentDurationInfo.minutes} Minutes</strong>
                </div>
                <div className="flex justify-between text-cowboy-sand">
                  <span>Scheduled Date:</span>
                  <strong className="text-cowboy-cream">{selectedDate}</strong>
                </div>
                <div className="flex justify-between text-cowboy-sand">
                  <span>Time Slot:</span>
                  <strong className="text-cowboy-cream">{selectedSlot}</strong>
                </div>
                <div className="flex justify-between text-cowboy-sand pt-2 border-t border-cowboy-brown/60">
                  <span>Total Amount:</span>
                  <strong className="text-sm font-bold text-cowboy-gold">₹{currentDurationInfo.price}</strong>
                </div>
                <div className="flex justify-between text-[11px] text-cowboy-beige">
                  <span>Credits Required:</span>
                  <span className="font-mono">{currentDurationInfo.credits} Credits</span>
                </div>
              </div>

              {/* Wallet Status */}
              <div className="p-3 rounded-xl bg-cowboy-dark/80 border border-cowboy-beige/20 text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-cowboy-sand">Your Wallet Balance:</span>
                  <span className="font-bold text-cowboy-gold">{walletBalance} Credits</span>
                </div>
                {walletBalance < currentDurationInfo.credits ? (
                  <div className="text-[11px] text-red-400 flex items-center space-x-1 pt-1">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Need {currentDurationInfo.credits - walletBalance} more credits. Direct UPI top-up will open.</span>
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-400 flex items-center space-x-1 pt-1">
                    <Check className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Sufficient credits available for instant confirmation!</span>
                  </div>
                )}
              </div>

              {errorMessage && (
                <div className="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Booking Button */}
              <button
                type="button"
                disabled={bookingLoading}
                onClick={handleConfirmBooking}
                className="w-full py-3.5 rounded-xl rose-button font-bold text-xs flex items-center justify-center space-x-2 shadow-xl disabled:opacity-50"
              >
                {bookingLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : walletBalance < currentDurationInfo.credits ? (
                  <>
                    <QrCode className="w-4 h-4" />
                    <span>Pay with Direct UPI (₹{currentDurationInfo.price})</span>
                  </>
                ) : (
                  <>
                    <Video className="w-4 h-4" />
                    <span>Confirm Call with {currentDurationInfo.credits} Credits</span>
                  </>
                )}
              </button>

              <div className="text-[10px] text-center text-cowboy-beige/60">
                Guaranteed auto-end timer • 100% encrypted WebRTC room
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrivateVideoCallBooking;
