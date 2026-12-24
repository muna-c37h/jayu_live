import React from 'react';

export const Privacy = () => {
  return (
    <div className="px-3.5 py-6 space-y-5">
      <h1 className="text-xl font-black text-white border-b border-dark-800 pb-3">Privacy Policy</h1>

      <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">1. Minimal Data</h2>
          <p>Only email, display name, and UPI receipt details are stored. No government ID required.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">2. Encrypted Calls</h2>
          <p>1-on-1 calls use encrypted peer-to-peer WebRTC and are never recorded.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">3. Payment Proofs</h2>
          <p>UPI screenshots are used solely for manual verification and never shared.</p>
        </section>
      </div>
    </div>
  );
};

export default Privacy;
