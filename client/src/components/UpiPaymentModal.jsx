import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Upload, QrCode, ShieldCheck, AlertCircle, CheckCircle2, Smartphone } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import { useAuth } from '../context/AuthContext';

export const UpiPaymentModal = () => {
  const { isUpiModalOpen, closeUpiModal, upiModalDefaults, refreshUser } = useAuth();
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState(upiModalDefaults.amount || 200);
  const [bookingId, setBookingId] = useState(upiModalDefaults.bookingId || '');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [upiId, setUpiId] = useState('jayu@upi');
  const [customQrImage, setCustomQrImage] = useState('');

  useEffect(() => {
    setAmount(upiModalDefaults.amount || 200);
    setBookingId(upiModalDefaults.bookingId || '');
  }, [upiModalDefaults]);

  useEffect(() => {
    if (!isUpiModalOpen) return;
    api.get('/payments/upi-info').then((res) => {
      if (res.data.success) {
        if (res.data.data.upiId) setUpiId(res.data.data.upiId);
        if (res.data.data.upiQrImage) setCustomQrImage(res.data.data.upiQrImage);
      }
    }).catch(() => {});
  }, [isUpiModalOpen]);

  if (!isUpiModalOpen) return null;

  const payeeName = 'Jayu';

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!utrNumber || utrNumber.trim().length < 4) {
      setErrorMessage('Enter valid 12-digit UTR number.');
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('utrNumber', utrNumber.trim());
      formData.append('amount', amount);
      if (bookingId) formData.append('bookingId', bookingId);

      if (screenshotFile) {
        formData.append('screenshot', screenshotFile);
      } else if (screenshotPreview) {
        formData.append('screenshotBase64', screenshotPreview);
      }

      const res = bookingId
        ? await api.post(`/bookings/${bookingId}/submit-payment`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        : await api.post('/payments/submit-upi', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

      if (res.data.success) {
        setSuccessMessage('Submitted! Waiting for Jayu verification.');
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.7 },
          colors: ['#EC4899', '#8B5CF6', '#FFFFFF'],
        });

        setTimeout(() => {
          if (refreshUser) refreshUser();
          closeUpiModal();
        }, 2200);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const upiIntentUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(bookingId || 'Jayu Booking')}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiIntentUrl)}&bgcolor=100E17&color=EC4899`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm">
      <div className="w-full max-w-[430px] rounded-t-3xl bg-dark-900 border-t border-x border-dark-700 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-dark-750 bg-dark-850">
          <div className="flex items-center space-x-2">
            <QrCode className="w-4 h-4 text-brand-pink" />
            <h3 className="text-sm font-bold text-white">Pay ₹{amount} via UPI</h3>
          </div>
          <button onClick={closeUpiModal} className="p-1.5 rounded-lg text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 safe-bottom">
          {/* Amount & Ref */}
          <div className="p-3.5 rounded-xl bg-dark-850 border border-brand-purple/30 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block">Payable</span>
              <span className="text-2xl font-black text-white font-mono">₹{amount}</span>
            </div>
            {bookingId && (
              <span className="text-[11px] font-mono font-bold text-brand-pink bg-brand-pink/10 px-2.5 py-1 rounded-lg">
                {bookingId}
              </span>
            )}
          </div>

          {/* QR + UPI ID + Direct App Pay */}
          <div className="p-3.5 rounded-xl bg-dark-850 border border-dark-750 flex flex-col items-center space-y-3">
            <img
              src={resolveMediaUrl(customQrImage) || qrCodeUrl}
              alt="UPI QR"
              className="w-32 h-32 rounded-xl object-contain bg-dark-950 p-1.5 border border-brand-pink/30"
              onError={(e) => {
                e.target.src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=jayu@upi';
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
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <a
              href={upiIntentUrl}
              className="w-full btn-secondary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
            >
              <Smartphone className="w-4 h-4 text-brand-pink" />
              <span>Open UPI App (GPay / PhonePe / Paytm)</span>
            </a>
          </div>

          {/* Proof Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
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

            {errorMessage && (
              <div className="flex items-center space-x-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="flex items-center space-x-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-3.5 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Payment Proof'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UpiPaymentModal;
