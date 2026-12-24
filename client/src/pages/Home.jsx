import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Video,
  MessageSquare,
  PhoneCall,
  Sparkles,
  Clock,
  ArrowRight,
  Flame,
  PlusCircle,
  Users,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import { DEFAULT_SERVICES, isShowOrCustomLabel, buildBookingLink } from '../constants/services';

const ICON_MAP = {
  video_call: Video,
  chat: MessageSquare,
  voice_call: PhoneCall,
  shows: Flame,
  demo: Sparkles,
  special_session: Flame,
  addon: PlusCircle,
};

const COLOR_MAP = {
  video_call: 'from-pink-500 to-rose-500',
  chat: 'from-purple-500 to-indigo-500',
  voice_call: 'from-fuchsia-500 to-pink-500',
  shows: 'from-rose-500 to-amber-500',
  custom: 'from-brand-pink to-brand-purple',
};

export const Home = () => {
  const [profile, setProfile] = useState({
    name: 'Jayu',
    age: 20,
    tagline: '1-on-1 Video, Audio & Chat',
    heroImage:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScwwG0Mk70xfLdW_l8pn5RFv28H9NTpzYpifnESTTPYg&s=10',
    isAvailableForCalls: true,
  });
  const [allServices, setAllServices] = useState(DEFAULT_SERVICES);

  useEffect(() => {
    const loadWebsiteData = async () => {
      try {
        const [profileRes, servicesRes] = await Promise.allSettled([
          api.get('/host/profile'),
          api.get('/services'),
        ]);
        if (profileRes.status === 'fulfilled' && profileRes.value.data?.success) {
          const p = profileRes.value.data.data;
          if (p) {
            setProfile((prev) => ({
              ...prev,
              name: p.name || prev.name,
              age: p.age || prev.age,
              tagline: p.tagline || prev.tagline,
              heroImage: p.heroImage || prev.heroImage,
              isAvailableForCalls: p.isAvailableForCalls !== false,
            }));
          }
        }
        if (servicesRes.status === 'fulfilled' && servicesRes.value.data?.success) {
          const svcs = servicesRes.value.data.data;
          if (Array.isArray(svcs) && svcs.length > 0) {
            setAllServices(svcs);
          }
        }
      } catch (err) {}
    };
    loadWebsiteData();
  }, []);

  const extraTypes = ['demo', 'addon', 'special_session'];
  const primaryServices = allServices.filter(
    (s) => !extraTypes.includes(s.type) && s.durations && s.durations.length > 0
  );
  const extras = allServices.filter((s) => extraTypes.includes(s.type) || !s.durations?.length);

  const allPrices = allServices.flatMap((s) => [
    ...(s.durations?.map((d) => Number(d.price)) || []),
    ...(s.price ? [Number(s.price)] : []),
  ]);
  const minPrice = allPrices.length > 0 ? Math.min(...allPrices.filter((p) => p > 0)) : 200;

  return (
    <div className="px-3.5 py-4 space-y-6">
      {/* Compact Mobile Hero Card */}
      <div className="glass-card p-3.5 border border-brand-purple/30 space-y-3.5 relative overflow-hidden">
        <div className="relative aspect-[4/3] rounded-xl overflow-hidden">
          <img
            src={resolveMediaUrl(profile.heroImage)}
            alt={`${profile.name} (Age ${profile.age})`}
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/20 to-transparent" />

          <div
            className={`absolute top-2.5 left-2.5 flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-dark-950/80 backdrop-blur-md border text-[11px] font-bold ${
              profile.isAvailableForCalls
                ? 'border-emerald-500/40 text-emerald-400'
                : 'border-slate-600 text-slate-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                profile.isAvailableForCalls ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
            <span>{profile.isAvailableForCalls ? 'Online' : 'Away'}</span>
          </div>

          <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-dark-950/80 backdrop-blur-md border border-brand-pink/50 text-[11px] font-bold text-brand-pink">
            AGE {profile.age}
          </div>

          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between">
            <div>
              <h1 className="text-2xl font-black text-white leading-none">{profile.name}</h1>
              <p className="text-xs text-slate-300 mt-1">{profile.tagline}</p>
            </div>
            <span className="text-xs font-mono font-bold text-white bg-dark-900/90 px-2.5 py-1 rounded-lg border border-dark-700">
              From ₹{minPrice}
            </span>
          </div>
        </div>

        {/* Primary Mobile CTAs */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to="/book"
            className="btn-primary py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-1.5"
          >
            <Video className="w-4 h-4" />
            <span>Book Now</span>
          </Link>

          <Link
            to="/chat"
            className="btn-secondary py-3 rounded-xl font-semibold text-sm flex items-center justify-center space-x-1.5"
          >
            <Users className="w-4 h-4 text-brand-purpleLight" />
            <span>Lounge</span>
          </Link>
        </div>

        {/* Minimal Trust Pills */}
        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
          <span className="flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>1-Time Pay</span>
          </span>
          <span className="flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>No Extra Fee</span>
          </span>
          <span className="flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>UPI Direct</span>
          </span>
        </div>
      </div>

      {/* Tap-to-Book Rates */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-base font-extrabold text-white">Select & Book</h2>
          <Link to="/services" className="text-xs text-brand-pink font-semibold flex items-center space-x-1">
            <span>All Rates</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="space-y-3">
          {primaryServices.map((svc) => {
            const Icon = ICON_MAP[svc.type] || Sparkles;
            const color = COLOR_MAP[svc.type] || COLOR_MAP.custom;
            return (
              <div key={svc.id || svc._id} className="glass-card p-3.5 border border-dark-750 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-white`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-white">{svc.title}</h3>
                  </div>
                  <Link
                    to={`/book?service=${svc.type}`}
                    className="text-xs font-bold text-brand-pink flex items-center space-x-1"
                  >
                    <span>Book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Quick Rate Chips */}
                <div className="grid grid-cols-2 gap-2">
                  {svc.durations.map((r, idx) => {
                    const showItem = isShowOrCustomLabel(svc, r);
                    return (
                      <Link
                        key={`${r.id || r.minutes}-${idx}`}
                        to={buildBookingLink(svc, r)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition active:scale-95 ${
                          r.isPopular || r.popular
                            ? 'bg-brand-pink/10 border-brand-pink/40 text-white'
                            : 'bg-dark-850 border-dark-750 text-slate-300'
                        }`}
                      >
                        {showItem ? (
                          <div className="min-w-0 pr-1.5">
                            <span className="block font-semibold text-white truncate">{r.label}</span>
                            <span className="flex items-center space-x-1 text-[10px] text-slate-400">
                              <Clock className="w-2.5 h-2.5 text-slate-500" />
                              <span>{r.minutes} Min</span>
                            </span>
                          </div>
                        ) : (
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span>{r.label || `${r.minutes} Min`}</span>
                          </span>
                        )}
                        <span className="font-mono font-bold text-white flex-shrink-0">₹{r.price}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Extras Row */}
      {extras.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {extras.map((item) => {
            const Icon = ICON_MAP[item.type] || Sparkles;
            const price = item.durations?.[0]?.price ?? item.price ?? 0;
            const sub = item.durations?.[0] ? `${item.durations[0].minutes} Min` : 'Add-on';
            return (
              <Link
                key={item.id || item._id}
                to={`/book?service=${item.type}`}
                className="p-3 rounded-2xl bg-dark-850 border border-dark-750 flex flex-col items-center text-center space-y-1 active:scale-95 transition"
              >
                <Icon className="w-4 h-4 text-brand-pink" />
                <span className="text-[11px] font-bold text-white leading-tight">{item.title}</span>
                <span className="text-[10px] text-slate-400">{sub}</span>
                <span className="text-sm font-black font-mono text-brand-purpleLight">₹{price}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Simple 4-Step Flow */}
      <div className="glass-card p-3.5 border border-dark-750 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">How It Works</h3>
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[
            { n: '1', t: 'Pick' },
            { n: '2', t: 'Pay UPI' },
            { n: '3', t: 'Verify' },
            { n: '4', t: 'Call' },
          ].map((s) => (
            <div key={s.n} className="p-2 rounded-xl bg-dark-850 border border-dark-750">
              <span className="w-5 h-5 rounded-full bg-brand-pink/20 text-brand-pink text-[10px] font-bold inline-flex items-center justify-center mb-1">
                {s.n}
              </span>
              <span className="block text-[11px] font-semibold text-white">{s.t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Compact Rules Strip */}
      <div className="flex flex-wrap gap-1.5 justify-center text-[10px] text-slate-400">
        <span className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
          Time Pass Wale Direct Block
        </span>
        <span className="px-2.5 py-1 rounded-full bg-dark-850 border border-dark-750">18+ Only</span>
        <span className="px-2.5 py-1 rounded-full bg-dark-850 border border-dark-750">Online Only</span>
        <span className="px-2.5 py-1 rounded-full bg-dark-850 border border-dark-750">No Real Meet</span>
        <span className="px-2.5 py-1 rounded-full bg-dark-850 border border-dark-750">Manual UPI Verify</span>
      </div>
    </div>
  );
};

export default Home;
