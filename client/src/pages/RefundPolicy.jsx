import React from 'react';

export const RefundPolicy = () => {
  return (
    <div className="px-3.5 py-6 space-y-5">
      <h1 className="text-xl font-black text-white border-b border-dark-800 pb-3">Refund Policy</h1>

      <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">1. Before Session</h2>
          <p>Unverified or rejected UPI submissions are not activated.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">2. Technical Issues</h2>
          <p>If a confirmed session cannot connect due to host issues, a reschedule is provided.</p>
        </section>

        <section className="glass-card p-3.5 space-y-1">
          <h2 className="text-sm font-bold text-brand-pink">3. Completed Calls</h2>
          <p>Once a session starts and completes, payments are final.</p>
        </section>
      </div>
    </div>
  );
};

export default RefundPolicy;
