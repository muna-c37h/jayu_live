import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Video,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  CheckCircle,
  Copy,
  Check,
  Upload,
  ArrowRight,
  PlusCircle,
  Smartphone,
  Flame,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_SERVICES, isShowOrCustomLabel } from '../constants/services';

const ICON_MAP = {
  video_call: Video,
  chat: MessageSquare,
  voice_call: PhoneCall,
  shows: Flame,
  demo: Sparkles,
  special_session: Flame,
  addon: PlusCircle,
};

const findInitialTierIndex = (svc, durationParam, showParam) => {
  const tiers = svc?.durations || [];
  if (tiers.length === 0) return 0;
  if (showParam) {
    const idx = tiers.findIndex(
      (t) =>
        t.label?.toLowerCase() === showParam.toLowerCase() ||
        t.id?.toLowerCase() === showParam.toLowerCase()
    );
    if (idx !== -1) return idx;
  }
  if (durationParam) {
    const idx = tiers.findIndex((t) => Number(t.minutes) === Number(durationParam));
    if (idx !== -1) return idx;
  }
  return 0;
};

export const BookingPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const preselectedService = searchParams.get('service') || 'voice_call';
  const preselectedDuration = Number(searchParams.get('duration')) || 0;
  const preselectedShow = searchParams.get('show') || '';

  const [step, setStep] = useState(1);
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [serviceType, setServiceType] = useState(preselectedService);
  const [selectedTierIndex, setSelectedTierIndex] = useState(() => {
    const svc =
      DEFAULT_SERVICES.find((s) => s.type === preselectedService || s.id === preselectedService) ||
      DEFAULT_SERVICES[0];
    return findInitialTierIndex(svc, preselectedDuration, preselectedShow);
  });
  const [includeAddon, setIncludeAddon] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(
    new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  );

  const [bookingData, setBookingData] = useState(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [upiId, setUpiId] = useState('jazz@upi');
  const [customQrImage, setCustomQrImage] = useState(null);
  const [payeeName, setPayeeName] = useState('Jazz');

  useEffect(() => {
    const fetchBookingConfig = async () => {
      try {
        const [upiRes, servicesRes] = await Promise.allSettled([
          api.get('/payments/upi-info'),
          api.get('/services'),
        ]);
        if (upiRes.status === 'fulfilled' && upiRes.value.data?.success && upiRes.value.data?.data) {
          if (upiRes.value.data.data.upiId) setUpiId(upiRes.value.data.data.upiId);
          if (upiRes.value.data.data.upiQrImage) setCustomQrImage(upiRes.value.data.data.upiQrImage);
          if (upiRes.value.data.data.payeeName) setPayeeName(upiRes.value.data.data.payeeName);
        }
        if (servicesRes.status === 'fulfilled' && servicesRes.value.data?.success) {
          const svcs = servicesRes.value.data.data || [];
          if (svcs.length > 0) {
            setServices(svcs);
            const matched = svcs.find(
              (s) => s.id === preselectedService || s.type === preselectedService
            );
            if (matched) {
              setSelectedTierIndex(findInitialTierIndex(matched, preselectedDuration, preselectedShow));
            }
          }
        }
      } catch (err) {}
    };
    fetchBookingConfig();
  }, [preselectedService, preselectedDuration, preselectedShow]);

  const addonSvc = services.find((s) => s.type === 'addon' || s.id === 'additional_feature');
  const addonPrice = Number(addonSvc?.price ?? 0);

  const activeService =
    services.find((s) => s.id === serviceType || s._id === serviceType || s.type === serviceType) ||
    services[0];
  const activeTiers = activeService?.durations || [];
  const activeTier = activeTiers[selectedTierIndex] || activeTiers[0] || null;

  const extraTypes = ['demo', 'addon', 'special_session'];
  const primaryServices = services.filter(
    (s) => !extraTypes.includes(s.type) && s.durations && s.durations.length > 0
  );
  const demoSvc = services.find((s) => s.type === 'demo');
  const specialSvc = services.find((s) => s.type === 'special_session');

  const calculateTotal = () => {
    let base = 0;
    if (activeService?.type === 'addon') {
      base = addonPrice;
    } else if (activeTier) {
      base = Number(activeTier.price) || 0;
    } else if (activeService?.price !== undefined) {
      base = Number(activeService.price) || 0;
    }
    return base + (includeAddon ? addonPrice : 0);
  };

  const totalPrice = calculateTotal();

  const handleSelectService = (svc) => {
    setServiceType(svc.id || svc._id || svc.type);
    setSelectedTierIndex(0);
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=/book');
      return;
    }

    setErrorMessage('');
    try {
      const hasCustomTierName = isShowOrCustomLabel(activeService, activeTier);
      const serviceTitle = hasCustomTierName
        ? activeTier.label
        : activeService?.title || 'Consultation';
      const duration = activeTier
        ? Number(activeTier.minutes)
        : activeService?.type === 'demo'
        ? 2
        : activeService?.type === 'special_session'
        ? 15
        : 0;

      const res = await api.post('/bookings', {
        serviceType: activeService?.type || serviceType,
        serviceName: serviceTitle,
        durationMinutes: duration,
        priceAmount: totalPrice,
        includeAddon,
        scheduledDate,
      });

      if (res.data.success) {
        setBookingData(res.data.data);
        setStep(2);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Booking failed.');
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!utrNumber || utrNumber.trim().length < 4) {
      setErrorMessage('Enter valid 12-digit UTR number.');
      return;
    }

    setSubmittingPayment(true);
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('utrNumber', utrNumber.trim());
      formData.append('amount', totalPrice);
      if (screenshotFile) formData.append('screenshot', screenshotFile);
      else if (screenshotPreview) formData.append('screenshotBase64', screenshotPreview);

      const res = await api.post(`/bookings/${bookingData._id}/submit-payment`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setBookingData(res.data.data);
        setStep(3);
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.7 },
          colors: ['#EC4899', '#8B5CF6', '#FFFFFF'],
        });
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setScreenshotFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setScreenshotPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const upiIntent = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName || 'Jazz')}&am=${totalPrice}&cu=INR&tn=${encodeURIComponent(bookingData?.bookingId || 'Jazz Booking')}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiIntent)}&bgcolor=100E17&color=EC4899`;

  return (
    <div className="px-3.5 py-4 space-y-4">
      {/* Compact Step Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">Book Session</h1>
        <div className="flex items-center space-x-1.5 text-[11px] font-bold">
          <span className={`px-2 py-0.5 rounded-full ${step === 1 ? 'bg-brand-pink text-white' : 'bg-dark-850 text-slate-400'}`}>
            1. Pick
          </span>
          <span className="text-slate-600">›</span>
          <span className={`px-2 py-0.5 rounded-full ${step === 2 ? 'bg-brand-pink text-white' : 'bg-dark-850 text-slate-400'}`}>
            2. Pay
          </span>
          <span className="text-slate-600">›</span>
          <span className={`px-2 py-0.5 rounded-full ${step === 3 ? 'bg-emerald-500 text-white' : 'bg-dark-850 text-slate-400'}`}>
            3. Done
          </span>
        </div>
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <form onSubmit={handleCreateBooking} className="glass-card p-4 space-y-4 border border-dark-750">
          {/* Service Type */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">Service</label>
            <div className="grid grid-cols-3 gap-2">
              {primaryServices.map((s) => {
                const Icon = ICON_MAP[s.type] || Sparkles;
                const isSelected = activeService === s;
                return (
                  <button
                    key={s.id || s._id}
                    type="button"
                    onClick={() => handleSelectService(s)}
                    className={`p-3 rounded-xl flex flex-col items-center justify-center space-y-1 border transition text-center ${
                      isSelected
                        ? 'border-brand-pink bg-brand-pink/15 text-white'
                        : 'border-dark-700 bg-dark-850 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-brand-pink flex-shrink-0" />
                    <span className="text-[11px] font-bold leading-tight">{s.title}</span>
                  </button>
                );
              })}
            </div>

            {(demoSvc || specialSvc) && (
              <div className="grid grid-cols-2 gap-2">
                {demoSvc && (
                  <button
                    type="button"
                    onClick={() => handleSelectService(demoSvc)}
                    className={`text-xs py-2 rounded-xl border font-semibold ${
                      activeService?.type === 'demo'
                        ? 'border-brand-pink bg-brand-pink/20 text-brand-pink'
                        : 'border-dark-700 bg-dark-850 text-slate-400'
                    }`}
                  >
                    Demo • ₹{demoSvc.durations?.[0]?.price ?? 0}
                  </button>
                )}
                {specialSvc && (
                  <button
                    type="button"
                    onClick={() => handleSelectService(specialSvc)}
                    className={`text-xs py-2 rounded-xl border font-semibold ${
                      activeService?.type === 'special_session'
                        ? 'border-brand-pink bg-brand-pink/20 text-brand-pink'
                        : 'border-dark-700 bg-dark-850 text-slate-400'
                    }`}
                  >
                    Special • ₹{specialSvc.durations?.[0]?.price ?? 0}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Duration / Show Selection */}
          {activeTiers.length > 0 &&
            activeService?.type !== 'demo' &&
            activeService?.type !== 'special_session' &&
            activeService?.type !== 'addon' && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  {activeService?.type === 'shows' ? 'Select Show' : 'Duration'}
                </label>
                <div
                  className={`grid gap-2 ${
                    activeService?.type === 'shows' ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {activeTiers.map((tier, idx) => {
                    const isCustom = isShowOrCustomLabel(activeService, tier);
                    const isPicked = selectedTierIndex === idx;
                    return (
                      <button
                        key={`${tier.id || tier.minutes}-${idx}`}
                        type="button"
                        onClick={() => setSelectedTierIndex(idx)}
                        className={`p-2.5 rounded-xl border transition ${
                          isCustom ? 'text-left flex items-center justify-between' : 'text-center'
                        } ${
                          isPicked
                            ? 'border-brand-purple bg-brand-purple/20 text-white'
                            : 'border-dark-700 bg-dark-850 text-slate-400'
                        }`}
                      >
                        {isCustom ? (
                          <>
                            <div className="min-w-0 pr-1.5">
                              <span className="text-xs font-bold text-white block truncate">
                                {tier.label}
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                {tier.minutes} Min
                              </span>
                            </div>
                            <span className="text-sm font-black text-brand-pink font-mono flex-shrink-0">
                              ₹{tier.price}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[11px] block">{tier.minutes} Min</span>
                            <span className="text-sm font-black text-brand-pink font-mono block">
                              ₹{tier.price}
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Add-on Toggle */}
          {addonSvc && (
            <label className="p-3 rounded-xl bg-dark-850 border border-dark-750 flex items-center justify-between cursor-pointer">
              <div className="flex items-center space-x-2 text-white font-semibold text-xs">
                <PlusCircle className="w-4 h-4 text-brand-purpleLight" />
                <span>Extra Add-on (+₹{addonPrice})</span>
              </div>
              <input
                type="checkbox"
                checked={includeAddon}
                onChange={(e) => setIncludeAddon(e.target.checked)}
                className="w-5 h-5 accent-brand-pink rounded"
              />
            </label>
          )}

          {/* Time */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">Date & Time</label>
            <input
              type="datetime-local"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
            />
          </div>

          {/* Total Bar */}
          <div className="p-3.5 rounded-xl bg-dark-850 border border-brand-purple/30 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block">Total (One-Time Pay)</span>
              <span className="text-2xl font-black text-white font-mono">₹{totalPrice}</span>
            </div>
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-brand-pink/20 text-brand-pink font-bold uppercase">
              UPI Only
            </span>
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            className="w-full btn-primary py-3.5 rounded-xl font-bold text-sm flex items-center justify-center space-x-2"
          >
            <span>Pay ₹{totalPrice}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center space-x-1.5 text-[11px] font-bold text-rose-300">
            <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
            <span>TIME PASS WALE DIRECT BLOCK</span>
          </div>
        </form>
      )}

      {/* STEP 2 */}
      {step === 2 && bookingData && (
        <form onSubmit={handleSubmitProof} className="glass-card p-4 space-y-4 border border-dark-750">
          <div className="p-3.5 rounded-xl bg-dark-850 border border-brand-purple/30 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono font-bold text-brand-pink block">{bookingData.bookingId}</span>
              <span className="text-xs text-white font-semibold">{bookingData.serviceName}</span>
            </div>
            <span className="text-2xl font-black text-white font-mono">₹{bookingData.priceAmount}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-850 border border-dark-750 flex flex-col items-center space-y-3">
            <img
              src={resolveMediaUrl(customQrImage) || qrUrl}
              alt="UPI QR"
              className="w-36 h-36 rounded-xl object-contain bg-dark-950 p-1.5 border border-brand-pink/30"
              onError={(e) => {
                e.target.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=jazz@upi';
              }}
            />

            <div className="w-full flex items-center space-x-2">
              <code className="flex-1 px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-brand-pink font-mono text-xs font-bold truncate">
                {upiId}
              </code>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="px-3 py-2 rounded-xl bg-brand-purple/20 border border-brand-purple/40 text-brand-purpleLight text-xs font-bold flex items-center space-x-1"
              >
                {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <a
              href={upiIntent}
              className="w-full btn-secondary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
            >
              <Smartphone className="w-4 h-4 text-brand-pink" />
              <span>Open UPI App</span>
            </a>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              required
              placeholder="12-digit UTR / Ref Number *"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-dark-950 border border-dark-700 text-white placeholder-slate-500 focus:outline-none focus:border-brand-pink font-mono text-sm"
            />

            <label className="flex items-center justify-center p-3.5 rounded-xl border border-dashed border-dark-700 bg-dark-950 cursor-pointer">
              {screenshotPreview ? (
                <div className="flex items-center space-x-3">
                  <img src={screenshotPreview} alt="Receipt" className="h-12 w-12 rounded-lg object-cover" />
                  <span className="text-xs text-emerald-400 font-semibold">Screenshot added (Tap to change)</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-xs text-slate-300 font-medium">
                  <Upload className="w-4 h-4 text-brand-purple" />
                  <span>Upload Payment Screenshot</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {errorMessage}
            </div>
          )}

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="btn-secondary px-4 py-3 rounded-xl text-xs font-bold"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submittingPayment}
              className="flex-1 btn-primary py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submittingPayment ? 'Submitting...' : 'Submit Proof'}</span>
            </button>
          </div>
        </form>
      )}

      {/* STEP 3 */}
      {step === 3 && bookingData && (
        <div className="glass-card p-6 rounded-2xl border border-dark-750 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
            <CheckCircle className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">Payment Submitted</h2>
            <p className="text-xs text-slate-400">Waiting for Jazz to verify your UPI receipt.</p>
          </div>

          <div className="p-3.5 rounded-xl bg-dark-850 border border-dark-750 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Booking ID</span>
              <span className="font-mono font-bold text-white">{bookingData.bookingId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Service</span>
              <span className="text-white font-semibold">{bookingData.serviceName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Amount</span>
              <span className="font-mono font-bold text-emerald-400">₹{bookingData.priceAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">UTR</span>
              <span className="font-mono text-slate-300">{utrNumber}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-primary py-3 rounded-xl text-xs font-bold"
            >
              My Bookings
            </button>
            <button
              onClick={() => navigate('/chat')}
              className="btn-secondary py-3 rounded-xl text-xs font-semibold"
            >
              Public Lounge
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingPage;
