import React, { useState } from 'react';
import { Mail, MessageSquare, ShieldCheck, Check, Send, QrCode } from 'lucide-react';

export const Contact = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold text-cowboy-rose uppercase tracking-widest">
          Get in Touch
        </span>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Contact VIP Support
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand max-w-xl mx-auto">
          Inquiries regarding private calls, custom requests, membership benefits, or UPI payment verification assistance.
        </p>
      </div>

      <div className="western-card p-8 sm:p-12 rounded-3xl border-cowboy-beige/30 shadow-2xl space-y-6">
        {submitted ? (
          <div className="text-center p-8 space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-serif font-bold text-cowboy-cream">Message Dispatched!</h3>
            <p className="text-xs text-cowboy-sand">
              Thank you for reaching out partner. Our VIP concierge team will respond within 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cowboy-beige mb-1">
                  Your Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Miller"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cowboy-deep border border-cowboy-beige/30 text-cowboy-cream placeholder:text-cowboy-beige/40 text-xs focus:outline-none focus:border-cowboy-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-cowboy-beige mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cowboy-deep border border-cowboy-beige/30 text-cowboy-cream placeholder:text-cowboy-beige/40 text-xs focus:outline-none focus:border-cowboy-gold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-cowboy-beige mb-1">
                Your Inquiry / Message
              </label>
              <textarea
                required
                rows={4}
                placeholder="How can we assist you with your Western experience?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-cowboy-deep border border-cowboy-beige/30 text-cowboy-cream placeholder:text-cowboy-beige/40 text-xs focus:outline-none focus:border-cowboy-gold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl rose-button font-bold text-xs flex items-center justify-center space-x-2 shadow-lg"
            >
              <Send className="w-4 h-4" />
              <span>Send Message to Sierra Rose Team</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Contact;
