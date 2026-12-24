import React from 'react';

export const Terms = () => {
  return (
    <div className="px-3.5 py-6 space-y-5">
      <h1 className="text-xl font-black text-white border-b border-dark-800 pb-3">Terms</h1>

      <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">1. 18+ Only</h2>
          <p>You must be 18 or older to use this platform.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">2. Online Only</h2>
          <p>All sessions are online via video, audio, or chat. No in-person meetings.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">3. UPI Payments</h2>
          <p>One-time UPI payment with genuine UTR & screenshot required. Fake proofs result in a ban.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">4. Conduct</h2>
          <p>No screen recording, screenshots, or harassment. Violations terminate access without refund.</p>
        </section>
      </div>
    </div>
  );
};

export default Terms;
