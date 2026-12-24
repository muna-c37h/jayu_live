import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import {
  Users, DollarSign, Calendar, CreditCard, Shield, TrendingUp,
  CheckCircle, XCircle, Clock, Eye, ChevronDown, ChevronUp,
  RefreshCw, Search, AlertTriangle, Star, MessageSquare, Video,
  BarChart3, Download, Filter, MoreVertical, Ban, UserCheck,
  Image as ImageIcon, Bell, Settings, LogOut, Home, FileText
} from 'lucide-react';

/* ─── tiny helpers ─── */
const badge = (status) => {
  const map = {
    pending:   'bg-yellow-500/20 text-yellow-400',
    approved:  'bg-green-500/20 text-green-400',
    rejected:  'bg-red-500/20 text-red-400',
    active:    'bg-green-500/20 text-green-400',
    suspended: 'bg-red-500/20 text-red-400',
    completed: 'bg-blue-500/20 text-blue-400',
    cancelled: 'bg-gray-500/20 text-gray-400',
    confirmed: 'bg-green-500/20 text-green-400',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${map[status] || 'bg-gray-500/20 text-gray-300'}`}>
      {status}
    </span>
  );
};

const StatCard = ({ icon: Icon, label, value, sub, color = 'text-gold' }) => (
  <div className="bg-dark-card border border-cream/10 rounded-xl p-5 hover:border-gold/30 transition-all">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-cream/50 text-sm mb-1">{label}</p>
        <p className={`text-2xl font-display font-bold ${color}`}>{value}</p>
        {sub && <p className="text-cream/40 text-xs mt-1">{sub}</p>}
      </div>
      <div className="p-2.5 rounded-lg bg-gold/10">
        <Icon size={20} className="text-gold" />
      </div>
    </div>
  </div>
);

/* ─────────────────── ADMIN DASHBOARD ─────────────────── */
const AdminDashboard = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [screenshotModal, setScreenshotModal] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, pendingRes, paymentsRes, bookingsRes] = await Promise.allSettled([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/payments/pending'),
        api.get('/payments/history'),
        api.get('/admin/bookings'),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.stats || statsRes.value.data);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data.users || []);
      if (pendingRes.status === 'fulfilled') setPendingPayments(pendingRes.value.data.payments || []);
      if (paymentsRes.status === 'fulfilled') setAllPayments(paymentsRes.value.data.payments || []);
      if (bookingsRes.status === 'fulfilled') setBookings(bookingsRes.value.data.bookings || []);
    } catch (e) {
      console.error('Admin fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* Payment actions */
  const handlePaymentAction = async (paymentId, action) => {
    setActionLoading(paymentId);
    try {
      const endpoint = action === 'approve' ? `/payments/${paymentId}/approve` : `/payments/${paymentId}/reject`;
      await api.post(endpoint);
      setPendingPayments((prev) => prev.filter((p) => (p._id || p.id) !== paymentId));
      fetchData();
    } catch (e) {
      alert(e.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  /* User actions */
  const handleUserStatus = async (userId, status) => {
    setActionLoading(userId);
    try {
      await api.put(`/admin/users/${userId}/status`, { status });
      setUsers((prev) => prev.map((u) => ((u._id || u.id) === userId ? { ...u, status } : u)));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUserRole = async (userId, role) => {
    setActionLoading(userId);
    try {
      await api.put(`/admin/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => ((u._id || u.id) === userId ? { ...u, role } : u)));
    } catch (e) {
      alert(e.response?.data?.message || 'Failed');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const tabs = [
    { key: 'overview', label: 'Overview', icon: BarChart3 },
    { key: 'payments', label: 'UPI Payments', icon: CreditCard },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'bookings', label: 'Bookings', icon: Calendar },
    { key: 'finance', label: 'Finance', icon: DollarSign },
  ];

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark">
      {/* Header */}
      <div className="bg-gradient-to-r from-dark via-brown/30 to-dark border-b border-cream/10">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-display text-gold">Admin Dashboard</h1>
              <p className="text-cream/50 text-sm mt-1">Welcome back, {user?.name || 'Admin'}</p>
            </div>
            <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 bg-gold/10 text-gold rounded-lg hover:bg-gold/20 transition-colors text-sm">
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-1 mt-6 overflow-x-auto pb-1 scrollbar-hide">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  tab === t.key
                    ? 'bg-gold/20 text-gold border border-gold/30'
                    : 'text-cream/50 hover:text-cream hover:bg-cream/5'
                }`}
              >
                <t.icon size={16} /> {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* ─── OVERVIEW TAB ─── */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? users.length} />
              <StatCard icon={DollarSign} label="Total Revenue" value={`₹${stats?.totalRevenue ?? 0}`} color="text-green-400" />
              <StatCard icon={Calendar} label="Total Bookings" value={stats?.totalBookings ?? bookings.length} />
              <StatCard icon={Clock} label="Pending Payments" value={pendingPayments.length} color="text-yellow-400" />
              <StatCard icon={CheckCircle} label="Completed Calls" value={stats?.completedCalls ?? 0} color="text-blue-400" />
              <StatCard icon={Star} label="Active Members" value={stats?.activeMemberships ?? 0} />
              <StatCard icon={MessageSquare} label="Live Sessions" value={stats?.liveSessions ?? 0} />
              <StatCard icon={AlertTriangle} label="Refund Requests" value={stats?.refundRequests ?? 0} color="text-rose-400" />
            </div>

            {/* Pending Payments Quick View */}
            {pendingPayments.length > 0 && (
              <div className="bg-dark-card border border-yellow-500/30 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-display text-yellow-400 flex items-center gap-2">
                    <AlertTriangle size={20} /> Pending UPI Verifications ({pendingPayments.length})
                  </h2>
                  <button onClick={() => setTab('payments')} className="text-gold text-sm hover:underline">View All →</button>
                </div>
                <div className="space-y-3">
                  {pendingPayments.slice(0, 3).map((p) => (
                    <div key={p._id || p.id} className="flex items-center justify-between bg-dark/50 rounded-lg p-3">
                      <div>
                        <p className="text-cream text-sm font-medium">{p.userName || p.user?.name || 'Customer'}</p>
                        <p className="text-cream/40 text-xs">UTR: {p.utrNumber || 'N/A'} • ₹{p.amount}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handlePaymentAction(p._id || p.id, 'approve')}
                          disabled={actionLoading === (p._id || p.id)}
                          className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs font-semibold hover:bg-green-500/30 disabled:opacity-50"
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => handlePaymentAction(p._id || p.id, 'reject')}
                          disabled={actionLoading === (p._id || p.id)}
                          className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-xs font-semibold hover:bg-red-500/30 disabled:opacity-50"
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Bookings */}
            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <h2 className="text-lg font-display text-gold mb-4">Recent Bookings</h2>
              {bookings.length === 0 ? (
                <p className="text-cream/40 text-sm">No bookings yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-cream/40 border-b border-cream/10">
                        <th className="text-left pb-3 font-medium">Customer</th>
                        <th className="text-left pb-3 font-medium">Service</th>
                        <th className="text-left pb-3 font-medium">Date</th>
                        <th className="text-left pb-3 font-medium">Duration</th>
                        <th className="text-left pb-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.slice(0, 8).map((b, i) => (
                        <tr key={b._id || b.id || i} className="border-b border-cream/5 hover:bg-cream/5">
                          <td className="py-3 text-cream">{b.customerName || b.user?.name || 'Customer'}</td>
                          <td className="py-3 text-cream/70">{b.serviceName || 'Video Call'}</td>
                          <td className="py-3 text-cream/70">{b.date ? new Date(b.date).toLocaleDateString() : '—'}</td>
                          <td className="py-3 text-cream/70">{b.duration || 15} min</td>
                          <td className="py-3">{badge(b.status || 'pending')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── UPI PAYMENTS TAB ─── */}
        {tab === 'payments' && (
          <div className="space-y-6">
            {/* Pending */}
            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <h2 className="text-lg font-display text-gold mb-4 flex items-center gap-2">
                <Clock size={20} /> Pending UPI Verifications
              </h2>
              {pendingPayments.length === 0 ? (
                <div className="text-center py-10">
                  <CheckCircle size={40} className="text-green-400 mx-auto mb-3" />
                  <p className="text-cream/50">All payments verified! 🎉</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingPayments.map((p) => (
                    <div key={p._id || p.id} className="bg-dark/50 border border-cream/10 rounded-xl p-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center text-gold font-bold text-sm">
                              {(p.userName || p.user?.name || 'C')[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-cream font-medium">{p.userName || p.user?.name || 'Customer'}</p>
                              <p className="text-cream/40 text-xs">{p.userEmail || p.user?.email || ''}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <p className="text-cream/40 text-xs">Amount</p>
                              <p className="text-green-400 font-semibold">₹{p.amount}</p>
                            </div>
                            <div>
                              <p className="text-cream/40 text-xs">Credits</p>
                              <p className="text-gold font-semibold">{p.credits || '—'}</p>
                            </div>
                            <div>
                              <p className="text-cream/40 text-xs">UTR Number</p>
                              <p className="text-cream font-mono text-xs">{p.utrNumber || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-cream/40 text-xs">Submitted</p>
                              <p className="text-cream/70">{p.createdAt ? new Date(p.createdAt).toLocaleString() : '—'}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {p.screenshotUrl && (
                            <button
                              onClick={() => setScreenshotModal(p.screenshotUrl)}
                              className="px-3 py-2 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-500/30"
                            >
                              <Eye size={14} className="inline mr-1" /> Screenshot
                            </button>
                          )}
                          <button
                            onClick={() => handlePaymentAction(p._id || p.id, 'approve')}
                            disabled={actionLoading === (p._id || p.id)}
                            className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm font-semibold hover:bg-green-500/30 disabled:opacity-50 transition-colors"
                          >
                            <CheckCircle size={14} className="inline mr-1" /> Approve
                          </button>
                          <button
                            onClick={() => handlePaymentAction(p._id || p.id, 'reject')}
                            disabled={actionLoading === (p._id || p.id)}
                            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg text-sm font-semibold hover:bg-red-500/30 disabled:opacity-50 transition-colors"
                          >
                            <XCircle size={14} className="inline mr-1" /> Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* All Payment History */}
            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <h2 className="text-lg font-display text-gold mb-4">All Payment History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-cream/40 border-b border-cream/10">
                      <th className="text-left pb-3 font-medium">User</th>
                      <th className="text-left pb-3 font-medium">Amount</th>
                      <th className="text-left pb-3 font-medium">Credits</th>
                      <th className="text-left pb-3 font-medium">UTR</th>
                      <th className="text-left pb-3 font-medium">Status</th>
                      <th className="text-left pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPayments.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-8 text-cream/40">No payments recorded yet.</td></tr>
                    ) : (
                      allPayments.map((p, i) => (
                        <tr key={p._id || p.id || i} className="border-b border-cream/5 hover:bg-cream/5">
                          <td className="py-3 text-cream">{p.userName || p.user?.name || '—'}</td>
                          <td className="py-3 text-green-400 font-semibold">₹{p.amount}</td>
                          <td className="py-3 text-gold">{p.credits || '—'}</td>
                          <td className="py-3 text-cream/50 font-mono text-xs">{p.utrNumber || '—'}</td>
                          <td className="py-3">{badge(p.status || 'pending')}</td>
                          <td className="py-3 text-cream/50">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─── USERS TAB ─── */}
        {tab === 'users' && (
          <div className="space-y-6">
            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h2 className="text-lg font-display text-gold flex items-center gap-2"><Users size={20} /> All Users ({users.length})</h2>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cream/40" />
                  <input
                    type="text"
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-dark border border-cream/10 rounded-lg text-cream text-sm focus:border-gold/50 outline-none w-64"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-cream/40 border-b border-cream/10">
                      <th className="text-left pb-3 font-medium">Name</th>
                      <th className="text-left pb-3 font-medium">Email</th>
                      <th className="text-left pb-3 font-medium">Role</th>
                      <th className="text-left pb-3 font-medium">Credits</th>
                      <th className="text-left pb-3 font-medium">Status</th>
                      <th className="text-left pb-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-8 text-cream/40">No users found.</td></tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u._id || u.id} className="border-b border-cream/5 hover:bg-cream/5">
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gold/20 flex items-center justify-center text-gold text-xs font-bold">
                                {(u.name || 'U')[0].toUpperCase()}
                              </div>
                              <span className="text-cream">{u.name}</span>
                            </div>
                          </td>
                          <td className="py-3 text-cream/60">{u.email}</td>
                          <td className="py-3">
                            <select
                              value={u.role}
                              onChange={(e) => handleUserRole(u._id || u.id, e.target.value)}
                              className="bg-dark border border-cream/10 text-cream rounded px-2 py-1 text-xs focus:border-gold/50 outline-none"
                            >
                              <option value="customer">Customer</option>
                              <option value="host">Host</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3 text-gold font-semibold">{u.walletBalance ?? u.credits ?? 0}</td>
                          <td className="py-3">{badge(u.status || 'active')}</td>
                          <td className="py-3">
                            {(u.status || 'active') === 'active' ? (
                              <button
                                onClick={() => handleUserStatus(u._id || u.id, 'suspended')}
                                disabled={actionLoading === (u._id || u.id)}
                                className="px-3 py-1 bg-red-500/20 text-red-400 rounded text-xs hover:bg-red-500/30 disabled:opacity-50"
                              >
                                <Ban size={12} className="inline mr-1" /> Suspend
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUserStatus(u._id || u.id, 'active')}
                                disabled={actionLoading === (u._id || u.id)}
                                className="px-3 py-1 bg-green-500/20 text-green-400 rounded text-xs hover:bg-green-500/30 disabled:opacity-50"
                              >
                                <UserCheck size={12} className="inline mr-1" /> Activate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─── BOOKINGS TAB ─── */}
        {tab === 'bookings' && (
          <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
            <h2 className="text-lg font-display text-gold mb-4 flex items-center gap-2"><Calendar size={20} /> All Bookings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-cream/40 border-b border-cream/10">
                    <th className="text-left pb-3 font-medium">ID</th>
                    <th className="text-left pb-3 font-medium">Customer</th>
                    <th className="text-left pb-3 font-medium">Date</th>
                    <th className="text-left pb-3 font-medium">Time</th>
                    <th className="text-left pb-3 font-medium">Duration</th>
                    <th className="text-left pb-3 font-medium">Credits</th>
                    <th className="text-left pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-8 text-cream/40">No bookings yet.</td></tr>
                  ) : (
                    bookings.map((b, i) => (
                      <tr key={b._id || b.id || i} className="border-b border-cream/5 hover:bg-cream/5">
                        <td className="py-3 text-cream/50 font-mono text-xs">{(b._id || b.id || '').toString().slice(-6)}</td>
                        <td className="py-3 text-cream">{b.customerName || b.user?.name || '—'}</td>
                        <td className="py-3 text-cream/70">{b.date ? new Date(b.date).toLocaleDateString() : '—'}</td>
                        <td className="py-3 text-cream/70">{b.time || b.timeSlot || '—'}</td>
                        <td className="py-3 text-cream/70">{b.duration || 15} min</td>
                        <td className="py-3 text-gold font-semibold">{b.credits || b.price || '—'}</td>
                        <td className="py-3">{badge(b.status || 'pending')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── FINANCE TAB ─── */}
        {tab === 'finance' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard icon={DollarSign} label="Total Revenue" value={`₹${stats?.totalRevenue ?? 0}`} color="text-green-400" />
              <StatCard icon={TrendingUp} label="This Month" value={`₹${stats?.monthlyRevenue ?? 0}`} color="text-green-400" />
              <StatCard icon={CreditCard} label="Pending Verifications" value={pendingPayments.length} color="text-yellow-400" />
            </div>

            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <h2 className="text-lg font-display text-gold mb-4">Revenue Summary</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-dark/50 rounded-lg p-4 text-center">
                  <p className="text-cream/40 text-xs mb-1">Video Calls</p>
                  <p className="text-xl font-display text-gold">₹{stats?.videoCallRevenue ?? 0}</p>
                </div>
                <div className="bg-dark/50 rounded-lg p-4 text-center">
                  <p className="text-cream/40 text-xs mb-1">Live Chat</p>
                  <p className="text-xl font-display text-gold">₹{stats?.liveChatRevenue ?? 0}</p>
                </div>
                <div className="bg-dark/50 rounded-lg p-4 text-center">
                  <p className="text-cream/40 text-xs mb-1">Memberships</p>
                  <p className="text-xl font-display text-gold">₹{stats?.membershipRevenue ?? 0}</p>
                </div>
                <div className="bg-dark/50 rounded-lg p-4 text-center">
                  <p className="text-cream/40 text-xs mb-1">Tips</p>
                  <p className="text-xl font-display text-gold">₹{stats?.tipRevenue ?? 0}</p>
                </div>
              </div>
            </div>

            {/* All Payments */}
            <div className="bg-dark-card border border-cream/10 rounded-xl p-6">
              <h2 className="text-lg font-display text-gold mb-4">Complete Transaction History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-cream/40 border-b border-cream/10">
                      <th className="text-left pb-3 font-medium">User</th>
                      <th className="text-left pb-3 font-medium">Type</th>
                      <th className="text-left pb-3 font-medium">Amount</th>
                      <th className="text-left pb-3 font-medium">Status</th>
                      <th className="text-left pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPayments.length === 0 ? (
                      <tr><td colSpan={5} className="text-center py-8 text-cream/40">No transactions yet.</td></tr>
                    ) : (
                      allPayments.map((p, i) => (
                        <tr key={p._id || p.id || i} className="border-b border-cream/5 hover:bg-cream/5">
                          <td className="py-3 text-cream">{p.userName || p.user?.name || '—'}</td>
                          <td className="py-3 text-cream/70 capitalize">{p.purpose || p.type || 'credit_purchase'}</td>
                          <td className="py-3 text-green-400 font-semibold">₹{p.amount}</td>
                          <td className="py-3">{badge(p.status || 'pending')}</td>
                          <td className="py-3 text-cream/50">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Screenshot Modal */}
      {screenshotModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setScreenshotModal(null)}>
          <div className="max-w-2xl max-h-[90vh] bg-dark-card rounded-xl overflow-hidden border border-cream/20" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-cream/10">
              <h3 className="text-gold font-display">Payment Screenshot</h3>
              <button onClick={() => setScreenshotModal(null)} className="text-cream/50 hover:text-cream">✕</button>
            </div>
            <div className="p-4">
              <img src={resolveMediaUrl(screenshotModal)} alt="Payment Screenshot" className="max-w-full max-h-[70vh] object-contain mx-auto rounded-lg" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
