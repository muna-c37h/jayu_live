import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Video, MessageSquare, PhoneCall, Clock, ArrowRight, Sparkles, Flame, PlusCircle, ShieldAlert } from 'lucide-react';
import api from '../services/api';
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

export const Services = () => {
  const [allServices, setAllServices] = useState(DEFAULT_SERVICES);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const res = await api.get('/services');
        if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setAllServices(res.data.data);
        }
      } catch (err) {}
    };
    fetchRates();
  }, []);

  const extraTypes = ['demo', 'addon', 'special_session'];
  const services = allServices.filter(
    (s) => !extraTypes.includes(s.type) && s.durations && s.durations.length > 0
  );
  const additionalServices = allServices.filter(
    (s) => extraTypes.includes(s.type) || !s.durations?.length
  );

  return (
    <div className="px-3.5 py-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">Rates</h1>
        <span className="text-[11px] px-2.5 py-1 rounded-full bg-brand-pink/15 text-brand-pink font-bold border border-brand-pink/30">
          One-Time Pay
        </span>
      </div>

      {/* Primary Services */}
      <div className="space-y-4">
        {services.map((svc) => {
          const Icon = ICON_MAP[svc.type] || Sparkles;
          return (
            <div key={svc.id || svc._id} className="glass-card p-4 border border-dark-750 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-pink to-brand-purple flex items-center justify-center text-white">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-bold text-white">{svc.title}</h2>
                </div>
                <Link
                  to={`/book?service=${svc.type}`}
                  className="btn-primary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1"
                >
                  <span>Book</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-dark-750 border border-dark-750 rounded-xl bg-dark-850 overflow-hidden">
                {svc.durations.map((d, idx) => (
                  <Link
                    key={idx}
                    to={buildBookingLink(svc, d)}
                    className="flex items-center justify-between px-3.5 py-3 text-xs active:bg-dark-750 transition"
                  >
                    <span className="text-slate-200 flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-semibold">{d.label || `${d.minutes} Min`}</span>
                      {isShowOrCustomLabel(svc, d) && (
                        <span className="text-[11px] text-slate-400 font-normal">({d.minutes} Min)</span>
                      )}
                      {d.isPopular && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase bg-brand-pink/20 text-brand-pink">
                          Popular
                        </span>
                      )}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white font-mono text-sm">₹{d.price}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-brand-pink" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Extras */}
      {additionalServices.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-white">Extras</h3>
          <div className="grid grid-cols-3 gap-2">
            {additionalServices.map((addon) => {
              const Icon = ICON_MAP[addon.type] || Sparkles;
              const price = addon.durations?.[0]?.price ?? addon.price ?? 0;
              const sub = addon.durations?.[0] ? `${addon.durations[0].minutes} Min` : 'Add-on';
              return (
                <Link
                  key={addon.id || addon._id}
                  to={`/book?service=${addon.type}`}
                  className="p-3 rounded-2xl bg-dark-850 border border-dark-750 flex flex-col items-center text-center space-y-1 active:scale-95 transition"
                >
                  <Icon className="w-4 h-4 text-brand-pink" />
                  <span className="text-xs font-bold text-white">{addon.title}</span>
                  <span className="text-[10px] text-slate-400">{sub}</span>
                  <span className="text-sm font-black font-mono text-brand-purpleLight">₹{price}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Strict Rule Notice */}
      <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center space-x-2 text-xs font-bold text-rose-300 uppercase tracking-wide">
        <ShieldAlert className="w-4 h-4 flex-shrink-0" />
        <span>Time Pass Wale Direct Block</span>
      </div>
    </div>
  );
};

export default Services;
