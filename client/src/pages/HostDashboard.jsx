import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  Video,
  Edit2,
  Save,
  ExternalLink,
  Sparkles,
  Check,
  X,
  Users,
  Calendar,
  IndianRupee,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  Globe,
  Clock,
  MessageSquare,
  Sliders,
} from 'lucide-react';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import LoungeChatPanel from '../components/LoungeChatPanel';

const PAGE_PATHS = {
  bookings: '/host',
  website: '/host/edit',
  lounge: '/host/lounge',
};

const getPageFromPath = (pathname) => {
  if (pathname.includes('/lounge')) return 'lounge';
  if (pathname.includes('/edit')) return 'website';
  return 'bookings';
};

export const HostDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState(() => getPageFromPath(location.pathname));
  const [bookingFilter, setBookingFilter] = useState('upcoming'); // 'upcoming' | 'pending' | 'confirmed' | 'history'
  const [editSection, setEditSection] = useState('rates'); // 'rates' | 'gallery' | 'profile'

  const [stats, setStats] = useState({
    totalClients: 0,
    totalBookings: 0,
    pendingPayments: 0,
    confirmedBookings: 0,
    completedConsultations: 0,
    totalVerifiedRevenue: 0,
  });
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [galleryImages, setGalleryImages] = useState([]);
  const [actionMessage, setActionMessage] = useState('');
  const [proofModalUrl, setProofModalUrl] = useState(null);

  // Rates Editor State
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [newServiceOpen, setNewServiceOpen] = useState(false);
  const [newServiceForm, setNewServiceForm] = useState({
    title: '',
    description: '',
    price: 500,
    minutes: 10,
  });

  // Gallery Upload State
  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryPreview, setGalleryPreview] = useState('');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryCategory, setGalleryCategory] = useState('portrait');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Profile / Website Info / UPI State
  const [profileForm, setProfileForm] = useState({
    name: 'Jayu',
    age: 20,
    tagline: '1-on-1 Video, Audio & Chat',
    bio: '',
    location: 'Mumbai, India',
    heroImage: '',
    upiId: 'jayu@upi',
    isAvailableForCalls: true,
  });
  const [heroImageFile, setHeroImageFile] = useState(null);
  const [heroImagePreview, setHeroImagePreview] = useState('');
  const [upiQrFile, setUpiQrFile] = useState(null);
  const [upiQrPreview, setUpiQrPreview] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setActivePage(getPageFromPath(location.pathname));
  }, [location.pathname]);

  const switchPage = (page) => {
    setActivePage(page);
    if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/host')) {
      const base = location.pathname.startsWith('/admin') ? '/admin' : '/host';
      const suffix = page === 'bookings' ? '' : page === 'website' ? '/edit' : '/lounge';
      navigate(`${base}${suffix}`);
    } else {
      const path = page === 'bookings' ? '/' : page === 'website' ? '/edit' : '/lounge';
      navigate(path);
    }
  };

  const showToast = (msg) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(''), 3000);
  };

  const fetchDashboardData = useCallback(async () => {
    try {
      const [dashRes, servicesRes, bookingsRes, galleryRes] = await Promise.all([
        api.get('/host/dashboard'),
        api.get('/services'),
        api.get('/bookings'),
        api.get('/host/gallery'),
      ]);

      if (dashRes.data.success) {
        setStats(dashRes.data.data.stats);
        const profile = dashRes.data.data.profile;
        if (profile) {
          setProfileForm({
            name: profile.name || 'Jayu',
            age: profile.age || 20,
            tagline: profile.tagline || '1-on-1 Video, Audio & Chat',
            bio: profile.bio || '',
            location: profile.location || 'Mumbai, India',
            heroImage: profile.heroImage || '',
            upiId: profile.upiId || 'jayu@upi',
            isAvailableForCalls: profile.isAvailableForCalls !== false,
          });
          if (profile.heroImage) setHeroImagePreview(profile.heroImage);
          if (profile.upiQrImage) setUpiQrPreview(profile.upiQrImage);
        }
      }

      if (servicesRes.data.success) setServices(servicesRes.data.data || []);
      if (bookingsRes.data.success) setBookings(bookingsRes.data.data || []);
      if (galleryRes.data.success) setGalleryImages(galleryRes.data.data || []);
    } catch (err) {
      console.error('Host dashboard error:', err);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  /* ─── Page 1 Actions: Approve / Reject / Complete Booking ─── */
  const handleVerifyPayment = async (bookingId, action) => {
    try {
      const res = await api.post(`/bookings/${bookingId}/verify-payment`, { action });
      if (res.data.success) {
        showToast(action === 'approve' ? 'Client approved & booking confirmed!' : 'Booking rejected.');
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleMarkCompleted = async (bookingId) => {
    try {
      const res = await api.post(`/bookings/${bookingId}/end-call`);
      if (res.data.success) {
        showToast('Session marked as completed.');
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update booking.');
    }
  };

  const handleToggleOnline = async () => {
    const next = !profileForm.isAvailableForCalls;
    setProfileForm((prev) => ({ ...prev, isAvailableForCalls: next }));
    try {
      await api.post('/host/availability', { isAvailableForCalls: next });
      showToast(next ? 'You are now Online for calls.' : 'Status set to Away.');
    } catch (err) {
      setProfileForm((prev) => ({ ...prev, isAvailableForCalls: !next }));
    }
  };

  /* ─── Page 2 Actions: Edit Rates, Gallery, Profile ─── */
  const handleStartEditService = (service) => {
    setEditingServiceId(service.id || service._id);
    setEditFormData({
      title: service.title,
      description: service.description || '',
      durations: service.durations ? JSON.parse(JSON.stringify(service.durations)) : [],
      price: service.price || 0,
    });
  };

  const handleSaveService = async (serviceId) => {
    try {
      const res = await api.put(`/services/${serviceId}`, editFormData);
      if (res.data.success) {
        showToast('Service rates updated on website!');
        setEditingServiceId(null);
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleAddDurationTier = () => {
    setEditFormData((prev) => ({
      ...prev,
      durations: [...(prev.durations || []), { minutes: 10, price: 500, label: '10 Minutes' }],
    }));
  };

  const handleRemoveDurationTier = (idx) => {
    setEditFormData((prev) => ({
      ...prev,
      durations: prev.durations.filter((_, i) => i !== idx),
    }));
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    if (!newServiceForm.title.trim()) return;
    try {
      const res = await api.post('/services', {
        title: newServiceForm.title.trim(),
        description: newServiceForm.description.trim(),
        type: 'custom',
        durations: [
          {
            minutes: Number(newServiceForm.minutes) || 10,
            price: Number(newServiceForm.price) || 500,
            label: `${Number(newServiceForm.minutes) || 10} Minutes`,
          },
        ],
      });
      if (res.data.success) {
        showToast('New rate package added!');
        setNewServiceOpen(false);
        setNewServiceForm({ title: '', description: '', price: 500, minutes: 10 });
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add service.');
    }
  };

  const handleGalleryFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setGalleryFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setGalleryPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleUploadGalleryPhoto = async (e) => {
    e.preventDefault();
    if (!galleryFile && !galleryUrlInput.trim()) {
      alert('Select an image file or paste an image URL.');
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      if (galleryFile) formData.append('image', galleryFile);
      else formData.append('url', galleryUrlInput.trim());
      formData.append('caption', galleryCaption.trim() || 'Jayu');
      formData.append('category', galleryCategory);

      const res = await api.post('/host/gallery', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        showToast('Photo published to Gallery!');
        setGalleryFile(null);
        setGalleryPreview('');
        setGalleryUrlInput('');
        setGalleryCaption('');
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Gallery upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeleteGalleryPhoto = async (id) => {
    if (!window.confirm('Delete this photo from the website gallery?')) return;
    try {
      const res = await api.delete(`/host/gallery/${id}`);
      if (res.data.success) {
        setGalleryImages((prev) => prev.filter((img) => (img._id || img.id) !== id));
        showToast('Gallery photo removed.');
      }
    } catch (err) {
      alert('Delete failed.');
    }
  };

  const handleHeroFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setHeroImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setHeroImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleQrFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUpiQrFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setUpiQrPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveWebsiteProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', profileForm.name.trim());
      formData.append('stageName', profileForm.name.trim());
      formData.append('age', profileForm.age);
      formData.append('tagline', profileForm.tagline.trim());
      formData.append('bio', profileForm.bio.trim());
      formData.append('location', profileForm.location.trim());
      formData.append('upiId', profileForm.upiId.trim());
      formData.append('isAvailableForCalls', profileForm.isAvailableForCalls);

      if (heroImageFile) {
        formData.append('heroImageFile', heroImageFile);
      } else if (profileForm.heroImage.trim()) {
        formData.append('heroImage', profileForm.heroImage.trim());
      }

      if (upiQrFile) {
        formData.append('qrScanner', upiQrFile);
      } else if (upiQrPreview && upiQrPreview.startsWith('data:')) {
        formData.append('upiQrImage', upiQrPreview);
      }

      const res = await api.put('/host/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        showToast('Website profile & UPI settings saved!');
        if (res.data.data?.heroImage) setHeroImagePreview(res.data.data.heroImage);
        if (res.data.data?.upiQrImage) setUpiQrPreview(res.data.data.upiQrImage);
        setHeroImageFile(null);
        setUpiQrFile(null);
        fetchDashboardData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save website settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  /* ─── Derived Lists for Page 1 ─── */
  const pendingApprovalList = bookings.filter(
    (b) => b.bookingStatus === 'Payment Verification' || b.bookingStatus === 'Pending Payment'
  );
  const confirmedUpcomingList = bookings.filter((b) => b.bookingStatus === 'Confirmed');
  const historyList = bookings.filter(
    (b) => b.bookingStatus === 'Completed' || b.bookingStatus === 'Cancelled'
  );

  const displayedBookings =
    bookingFilter === 'pending'
      ? pendingApprovalList
      : bookingFilter === 'confirmed'
      ? confirmedUpcomingList
      : bookingFilter === 'history'
      ? historyList
      : [...pendingApprovalList, ...confirmedUpcomingList];

  return (
    <div className="px-3.5 py-4 space-y-4">
      {/* Host Header */}
      <div className="glass-card p-3.5 rounded-2xl border border-dark-750 flex items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5 min-w-0">
          <img
            src={
              resolveMediaUrl(heroImagePreview) ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'
            }
            alt={profileForm.name}
            className="w-11 h-11 rounded-xl object-cover ring-2 ring-brand-pink flex-shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-base font-black text-white truncate">
              {profileForm.name} Host Panel
            </h1>
            <button
              onClick={handleToggleOnline}
              className="flex items-center space-x-1.5 text-[11px] font-semibold text-slate-300"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  profileForm.isAvailableForCalls ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              <span>{profileForm.isAvailableForCalls ? 'Online for Calls' : 'Away'}</span>
            </button>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <span className="text-[10px] uppercase text-brand-pink font-bold block">Verified</span>
          <span className="text-sm font-black font-mono text-white">
            ₹{stats.totalVerifiedRevenue || 0}
          </span>
        </div>
      </div>

      {/* 3-Page Host Admin Navigation */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-dark-900 border border-dark-750">
        <button
          onClick={() => switchPage('bookings')}
          className={`py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition ${
            activePage === 'bookings'
              ? 'bg-gradient-to-r from-brand-pink to-brand-purple text-white shadow-glow-pink'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">Bookings</span>
          {pendingApprovalList.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-white text-dark-950">
              {pendingApprovalList.length}
            </span>
          )}
        </button>

        <button
          onClick={() => switchPage('website')}
          className={`py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition ${
            activePage === 'website'
              ? 'bg-gradient-to-r from-brand-pink to-brand-purple text-white shadow-glow-pink'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">Edit Site</span>
        </button>

        <button
          onClick={() => switchPage('lounge')}
          className={`py-2.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition ${
            activePage === 'lounge'
              ? 'bg-gradient-to-r from-brand-pink to-brand-purple text-white shadow-glow-pink'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">Lounge</span>
        </button>
      </div>

      {actionMessage && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          PAGE 1: UPCOMING BOOKINGS, PRICES & CLIENT APPROVALS
         ═══════════════════════════════════════════════════════════════ */}
      {activePage === 'bookings' && (
        <div className="space-y-4">
          {/* Quick Status Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center">
              <span className="text-[10px] uppercase text-amber-300 font-bold block">Approve</span>
              <span className="text-lg font-black text-amber-400">{pendingApprovalList.length}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
              <span className="text-[10px] uppercase text-emerald-300 font-bold block">Upcoming</span>
              <span className="text-lg font-black text-emerald-400">{confirmedUpcomingList.length}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-dark-850 border border-dark-750 text-center">
              <span className="text-[10px] uppercase text-slate-400 font-bold block">Clients</span>
              <span className="text-lg font-black text-white">{stats.totalClients || 0}</span>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px] font-bold">
            {[
              { id: 'upcoming', label: `All Upcoming (${pendingApprovalList.length + confirmedUpcomingList.length})` },
              { id: 'pending', label: `Needs Approval (${pendingApprovalList.length})` },
              { id: 'confirmed', label: `Confirmed (${confirmedUpcomingList.length})` },
              { id: 'history', label: `History (${historyList.length})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setBookingFilter(f.id)}
                className={`px-3 py-1.5 rounded-full whitespace-nowrap transition ${
                  bookingFilter === f.id
                    ? 'bg-brand-pink text-white'
                    : 'bg-dark-850 text-slate-400 border border-dark-750'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Upcoming Bookings & Client Approval Cards */}
          <div className="space-y-3">
            {displayedBookings.length === 0 ? (
              <div className="glass-card p-7 text-center rounded-2xl border border-dark-750 space-y-2">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-sm font-bold text-white">No bookings in this view</p>
                <p className="text-xs text-slate-400">New client bookings & UPI receipts appear here.</p>
              </div>
            ) : (
              displayedBookings.map((b) => {
                const isPending =
                  b.bookingStatus === 'Payment Verification' || b.bookingStatus === 'Pending Payment';
                const isConfirmed = b.bookingStatus === 'Confirmed';

                return (
                  <div
                    key={b._id}
                    className={`glass-card p-4 rounded-2xl border space-y-3 ${
                      isPending
                        ? 'border-amber-500/40 bg-amber-500/5'
                        : isConfirmed
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-dark-750'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <img
                          src={
                            b.customer?.avatar ||
                            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200'
                          }
                          alt={b.customer?.name || 'Client'}
                          className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-dark-700"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono font-bold text-brand-pink">
                              {b.bookingId}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase ${
                                isPending
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : isConfirmed
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-dark-800 text-slate-400'
                              }`}
                            >
                              {isPending ? 'Approve Client' : b.bookingStatus}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white truncate">
                            {b.customer?.name || 'Client'}
                          </h4>
                          <p className="text-[11px] text-slate-300 truncate">{b.serviceName}</p>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="text-lg font-black text-white font-mono block">
                          ₹{b.priceAmount}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center justify-end space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{b.durationMinutes}m</span>
                        </span>
                      </div>
                    </div>

                    {/* Details Box */}
                    <div className="p-2.5 rounded-xl bg-dark-950 border border-dark-800 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Schedule</span>
                        <span className="text-white font-medium">
                          {b.scheduledDate
                            ? new Date(b.scheduledDate).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Immediate'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Client Email</span>
                        <span className="text-slate-200 truncate max-w-[190px]">
                          {b.customer?.email || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">UPI UTR</span>
                        <span className="font-mono font-bold text-brand-purpleLight">
                          {b.utrNumber || 'Awaiting Proof'}
                        </span>
                      </div>
                    </div>

                    {b.screenshotUrl && (
                      <button
                        type="button"
                        onClick={() => setProofModalUrl(b.screenshotUrl)}
                        className="w-full relative rounded-xl overflow-hidden border border-dark-700 max-h-28 block text-left"
                      >
                        <img src={resolveMediaUrl(b.screenshotUrl)} alt="Payment Proof" className="w-full h-28 object-cover" />
                        <span className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/75 text-[10px] font-bold text-white flex items-center space-x-1">
                          <ExternalLink className="w-3 h-3" />
                          <span>View Receipt</span>
                        </span>
                      </button>
                    )}

                    {/* Action Buttons */}
                    {isPending ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleVerifyPayment(b._id, 'approve')}
                          className="btn-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve Client</span>
                        </button>
                        <button
                          onClick={() => handleVerifyPayment(b._id, 'reject')}
                          className="py-2.5 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center space-x-1"
                        >
                          <X className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : isConfirmed ? (
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/video-room/${b.meetingRoomId}`}
                          className="flex-1 btn-primary py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Start Call</span>
                        </Link>
                        <Link
                          to={
                            b.customer?._id || b.customer?.id
                              ? `/private-chat?clientId=${encodeURIComponent(b.customer._id || b.customer.id)}`
                              : '/private-chat'
                          }
                          className="px-3 py-2 btn-secondary rounded-xl text-xs font-semibold flex items-center space-x-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat</span>
                        </Link>
                        <button
                          onClick={() => handleMarkCompleted(b._id)}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        >
                          Done
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {/* Active Prices Section (Quick Glance + Jump to Edit) */}
          <div className="glass-card p-4 rounded-2xl border border-dark-750 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <IndianRupee className="w-4 h-4 text-brand-pink" />
                <h2 className="text-sm font-extrabold text-white">Your Live Prices</h2>
              </div>
              <button
                onClick={() => {
                  setEditSection('rates');
                  switchPage('website');
                }}
                className="text-xs font-bold text-brand-pink flex items-center space-x-1"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit Prices</span>
              </button>
            </div>

            <div className="space-y-2">
              {services.map((svc) => (
                <div
                  key={svc.id || svc._id}
                  className="p-2.5 rounded-xl bg-dark-850 border border-dark-750 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{svc.title}</span>
                    {!svc.durations?.length && (
                      <span className="text-xs font-mono font-bold text-brand-pink">₹{svc.price}</span>
                    )}
                  </div>
                  {svc.durations && svc.durations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {svc.durations.map((d, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 rounded-lg bg-dark-950 border border-dark-750 text-[11px] text-slate-300 font-mono"
                        >
                          {d.minutes}m: <strong className="text-white">₹{d.price}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          PAGE 2: EDIT WEBSITE DATA (RATES, GALLERY PICS, PROFILE & UPI)
         ═══════════════════════════════════════════════════════════════ */}
      {activePage === 'website' && (
        <div className="space-y-4">
          {/* Sub-section Selector */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'rates', label: 'Rates', icon: IndianRupee },
              { id: 'gallery', label: 'Gallery Pics', icon: ImageIcon },
              { id: 'profile', label: 'Site & UPI', icon: Globe },
            ].map((sec) => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  onClick={() => setEditSection(sec.id)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 border transition ${
                    editSection === sec.id
                      ? 'bg-brand-pink/20 border-brand-pink text-white'
                      : 'bg-dark-850 border-dark-750 text-slate-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-brand-pink" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          {/* ── 2A: Edit Website Rates ── */}
          {editSection === 'rates' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Edit Website Rates</h2>
                <button
                  onClick={() => setNewServiceOpen(!newServiceOpen)}
                  className="btn-secondary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5 text-brand-pink" />
                  <span>Add Package</span>
                </button>
              </div>

              {newServiceOpen && (
                <form
                  onSubmit={handleCreateService}
                  className="glass-card p-3.5 rounded-2xl border border-brand-pink/40 space-y-2.5"
                >
                  <h3 className="text-xs font-bold text-brand-pink uppercase">New Service Package</h3>
                  <input
                    type="text"
                    required
                    placeholder="Service Title (e.g. VIP Video Call)"
                    value={newServiceForm.title}
                    onChange={(e) => setNewServiceForm({ ...newServiceForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      required
                      placeholder="Minutes"
                      value={newServiceForm.minutes}
                      onChange={(e) => setNewServiceForm({ ...newServiceForm, minutes: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                    />
                    <input
                      type="number"
                      required
                      placeholder="Price ₹"
                      value={newServiceForm.price}
                      onChange={(e) => setNewServiceForm({ ...newServiceForm, price: e.target.value })}
                      className="px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <button type="submit" className="btn-primary flex-1 py-2 rounded-xl text-xs font-bold">
                      Create Package
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewServiceOpen(false)}
                      className="btn-secondary px-3 py-2 rounded-xl text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {services.map((svc) => {
                const svcId = svc.id || svc._id;
                const isEditing = editingServiceId === svcId;
                return (
                  <div key={svcId} className="glass-card p-4 rounded-2xl border border-dark-750 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white truncate">{svc.title}</h4>
                      {!isEditing ? (
                        <button
                          onClick={() => handleStartEditService(svc)}
                          className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 flex-shrink-0"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-1.5 flex-shrink-0">
                          <button
                            onClick={() => handleSaveService(svcId)}
                            className="btn-primary px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1"
                          >
                            <Save className="w-3 h-3" />
                            <span>Save</span>
                          </button>
                          <button
                            onClick={() => setEditingServiceId(null)}
                            className="px-2.5 py-1.5 rounded-lg text-xs bg-dark-800 text-slate-400"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>

                    {!isEditing ? (
                      svc.durations && svc.durations.length > 0 ? (
                        <div className="divide-y divide-dark-750 border border-dark-750 rounded-xl bg-dark-850 text-xs">
                          {svc.durations.map((d, i) => (
                            <div key={i} className="flex justify-between px-3 py-2">
                              <span className="text-slate-300">
                                {d.label || `${d.minutes} Min`}
                                {d.label && !/^\d+\s*min(utes)?$/i.test(d.label.trim())
                                  ? ` (${d.minutes} Min)`
                                  : ''}
                              </span>
                              <span className="font-mono font-bold text-white">₹{d.price}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-dark-850 text-xs flex justify-between">
                          <span className="text-slate-400">Flat Rate</span>
                          <span className="font-mono font-bold text-white">₹{svc.price}</span>
                        </div>
                      )
                    ) : (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editFormData.title}
                          onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                          placeholder="Service Title"
                          className="w-full px-3 py-2 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs"
                        />
                        <textarea
                          rows={2}
                          value={editFormData.description}
                          onChange={(e) =>
                            setEditFormData({ ...editFormData, description: e.target.value })
                          }
                          placeholder="Short description"
                          className="w-full px-3 py-2 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs"
                        />

                        {editFormData.durations && editFormData.durations.length > 0 ? (
                          <div className="space-y-2">
                            {editFormData.durations.map((d, idx) => (
                              <div key={idx} className="flex items-center space-x-1.5">
                                <input
                                  type="text"
                                  value={d.label || ''}
                                  onChange={(e) => {
                                    const updated = [...editFormData.durations];
                                    updated[idx].label = e.target.value;
                                    setEditFormData({ ...editFormData, durations: updated });
                                  }}
                                  placeholder="Label / Show"
                                  className="w-28 px-2 py-1.5 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs"
                                  title="Package / Show Name"
                                />
                                <input
                                  type="number"
                                  value={d.minutes}
                                  onChange={(e) => {
                                    const updated = [...editFormData.durations];
                                    const nextMin = Number(e.target.value);
                                    const prevLabel = (updated[idx].label || '').trim();
                                    updated[idx].minutes = nextMin;
                                    if (!prevLabel || /^\d+\s*min(utes)?$/i.test(prevLabel)) {
                                      updated[idx].label = `${nextMin} Min`;
                                    }
                                    setEditFormData({ ...editFormData, durations: updated });
                                  }}
                                  className="w-14 px-2 py-1.5 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                                  title="Minutes"
                                />
                                <span className="text-[11px] text-slate-400">m</span>
                                <input
                                  type="number"
                                  value={d.price}
                                  onChange={(e) => {
                                    const updated = [...editFormData.durations];
                                    updated[idx].price = Number(e.target.value);
                                    setEditFormData({ ...editFormData, durations: updated });
                                  }}
                                  className="flex-1 min-w-[60px] px-2.5 py-1.5 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                                  title="Price ₹"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDurationTier(idx)}
                                  className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={handleAddDurationTier}
                              className="w-full py-1.5 rounded-lg border border-dashed border-dark-700 text-[11px] font-bold text-brand-pink"
                            >
                              + Add Duration Tier
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-slate-400">Price ₹</span>
                            <input
                              type="number"
                              value={editFormData.price}
                              onChange={(e) =>
                                setEditFormData({ ...editFormData, price: Number(e.target.value) })
                              }
                              className="flex-1 px-3 py-1.5 rounded-lg bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── 2B: Edit Gallery Pics ── */}
          {editSection === 'gallery' && (
            <div className="space-y-4">
              <form
                onSubmit={handleUploadGalleryPhoto}
                className="glass-card p-4 rounded-2xl border border-dark-750 space-y-3"
              >
                <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Upload className="w-4 h-4 text-brand-pink" />
                  <span>Add Gallery Pic</span>
                </h2>

                <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-dark-700 bg-dark-950 cursor-pointer">
                  {galleryPreview ? (
                    <img src={galleryPreview} alt="Preview" className="max-h-40 rounded-lg object-contain" />
                  ) : (
                    <div className="text-center space-y-1">
                      <ImageIcon className="w-6 h-6 text-brand-pink mx-auto" />
                      <span className="text-xs text-slate-300 block">Tap to pick image file</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryFileChange}
                    className="hidden"
                  />
                </label>

                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs focus:outline-none focus:border-brand-pink"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Caption"
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs focus:outline-none focus:border-brand-pink"
                  />
                  <select
                    value={galleryCategory}
                    onChange={(e) => setGalleryCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs focus:outline-none focus:border-brand-pink"
                  >
                    <option value="portrait">Portraits</option>
                    <option value="lifestyle">Lifestyle</option>
                    <option value="glamour">Glamour</option>
                    <option value="casual">Casual</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className="w-full btn-primary py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  {uploadingPhoto ? 'Uploading...' : 'Publish to Gallery'}
                </button>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Live Gallery Photos ({galleryImages.length})
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {galleryImages.map((img) => {
                    const id = img._id || img.id;
                    return (
                      <div
                        key={id}
                        className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-dark-850 border border-dark-750"
                      >
                        <img src={resolveMediaUrl(img.url)} alt={img.caption} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-transparent to-transparent" />
                        <button
                          type="button"
                          onClick={() => handleDeleteGalleryPhoto(id)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-rose-600/90 text-white"
                          aria-label="Delete photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-2 left-2 right-2">
                          <span className="text-[11px] font-bold text-white block truncate">
                            {img.caption || 'Jayu'}
                          </span>
                          <span className="text-[9px] uppercase text-brand-pink font-bold">
                            {img.category} • ♥ {img.likes || 0}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── 2C: Edit Website Hero, Profile & UPI ── */}
          {editSection === 'profile' && (
            <form
              onSubmit={handleSaveWebsiteProfile}
              className="glass-card p-4 rounded-2xl border border-dark-750 space-y-3.5"
            >
              <h2 className="text-sm font-bold text-white">Website Profile & UPI Settings</h2>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Display Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Age</label>
                  <input
                    type="number"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Home Tagline</label>
                <input
                  type="text"
                  value={profileForm.tagline}
                  onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs"
                />
              </div>

              {/* Hero Image Upload or URL */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-300">Home Hero Photo</label>
                <label className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-dark-700 bg-dark-950 cursor-pointer">
                  {heroImagePreview ? (
                    <img
                      src={resolveMediaUrl(heroImagePreview)}
                      alt="Hero Preview"
                      className="max-h-32 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Upload Home Cover Photo</span>
                  )}
                  <input type="file" accept="image/*" onChange={handleHeroFileChange} className="hidden" />
                </label>
                <input
                  type="url"
                  placeholder="Or paste Hero Image URL"
                  value={profileForm.heroImage}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, heroImage: e.target.value });
                    if (e.target.value.trim()) setHeroImagePreview(e.target.value.trim());
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-dark-950 border border-dark-700 text-white text-xs"
                />
              </div>

              <div className="pt-2 border-t border-dark-800 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">UPI ID</label>
                  <input
                    type="text"
                    required
                    value={profileForm.upiId}
                    onChange={(e) => setProfileForm({ ...profileForm, upiId: e.target.value })}
                    placeholder="jayu@upi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-dark-950 border border-dark-700 text-brand-pink font-mono text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">UPI QR Image</label>
                  <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-dark-700 bg-dark-950 cursor-pointer">
                    {upiQrPreview ? (
                      <img src={resolveMediaUrl(upiQrPreview)} alt="QR" className="max-h-32 rounded-lg object-contain" />
                    ) : (
                      <div className="text-center space-y-1">
                        <Sparkles className="w-6 h-6 text-brand-pink mx-auto" />
                        <span className="text-xs text-slate-300 block">Upload QR Image</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={handleQrFileChange} className="hidden" />
                  </label>
                </div>

                <label className="flex items-center justify-between p-3 rounded-xl bg-dark-850 border border-dark-750 cursor-pointer">
                  <span className="text-xs font-semibold text-white">Online for Calls</span>
                  <input
                    type="checkbox"
                    checked={profileForm.isAvailableForCalls}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, isAvailableForCalls: e.target.checked })
                    }
                    className="w-5 h-5 accent-brand-pink rounded"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full btn-primary py-3 rounded-xl text-sm font-bold disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Website Data'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          PAGE 3: LOUNGE (GROUP CHATS — ADMIN-ONLY PIC UPLOADS)
         ═══════════════════════════════════════════════════════════════ */}
      {activePage === 'lounge' && <LoungeChatPanel embedded />}

      {/* Payment Screenshot Lightbox */}
      {proofModalUrl && (
        <div
          onClick={() => setProofModalUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[400px] w-full glass-card p-3 rounded-2xl border border-dark-700 space-y-2"
          >
            <button
              onClick={() => setProofModalUrl(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-dark-900/90 text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={resolveMediaUrl(proofModalUrl)} alt="UPI Proof" className="w-full max-h-[75dvh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};

export default HostDashboard;
