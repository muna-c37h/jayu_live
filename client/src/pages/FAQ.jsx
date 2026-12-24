import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Video, QrCode, Shield, Clock } from 'lucide-react';

export const FAQ = () => {
  const [activeIdx, setActiveIdx] = useState(0);

  const faqList = [
    {
      q: 'How does the direct UPI payment with screenshot work?',
      a: 'We use a straightforward UPI workflow with zero third-party gateway friction. Simply select your credit package or call duration, scan our high-resolution UPI QR code (or transfer directly to sierrarose@upi using Google Pay, PhonePe, Paytm, or BHIM), and upload your payment screenshot with the 12-digit UTR reference number. Verification takes seconds in demo mode or a few minutes under manual host review!',
    },
    {
      q: 'Do I need to download Zoom or special software for video calls?',
      a: 'No! All video calls take place inside our private browser-based WebRTC video room. It works smoothly on Google Chrome, Safari, Edge, and mobile browsers on both iOS and Android.',
    },
    {
      q: 'Can other people watch my private 1-on-1 video call?',
      a: 'Never. Our private rooms are strictly 1-on-1 peer-to-peer WebRTC rooms. Only the authenticated customer holding the booking and Sierra Rose have access keys to that room.',
    },
    {
      q: 'What are the benefits of VIP Membership (Bronze, Silver, Gold)?',
      a: 'Members receive monthly complimentary wallet credits, discounts up to 20% on all private video calls, free entry into live saloon streams, priority time slot bookings, and exclusive access to Sierra’s private photo archives.',
    },
    {
      q: 'How does the automatic call end timer work?',
      a: 'Our synchronized server timer displays the exact remaining duration throughout your private call. A gentle 1-minute warning alert sounds before time runs out. When the timer reaches 0, the session concludes automatically so there are never unexpected charges.',
    },
    {
      q: 'What happens if I need to cancel my call?',
      a: 'You can cancel any confirmed booking prior to its start time directly from your Customer Dashboard. All credits used for the booking are immediately refunded back into your wallet.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-3">
        <span className="text-xs font-bold text-cowboy-rose uppercase tracking-widest">
          Knowledge Base
        </span>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand max-w-xl mx-auto">
          Everything you need to know about private video calls, direct UPI payments, and our Western VIP saloon.
        </p>
      </div>

      <div className="space-y-4">
        {faqList.map((item, idx) => {
          const isOpen = activeIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-cowboy-beige/20 bg-cowboy-deep/60 overflow-hidden transition"
            >
              <button
                type="button"
                onClick={() => setActiveIdx(isOpen ? null : idx)}
                className="w-full px-6 py-4 flex items-center justify-between text-left text-sm font-semibold text-cowboy-cream hover:text-cowboy-gold transition"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 text-cowboy-sand transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 text-xs text-cowboy-sand leading-relaxed border-t border-cowboy-brown/60 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FAQ;
