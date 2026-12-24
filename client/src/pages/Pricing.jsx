import React from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Coins, Check, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Pricing = () => {
  const { openUpiModal } = useAuth();

  const packages = [
    { id: 'p1', credits: 25, price: 499, title: 'Starter Wrangler', bonus: 'Standard Credits', desc: 'Ideal for testing out a 5-minute quick catchup call.' },
    { id: 'p2', credits: 60, price: 999, title: 'Rodeo Fan Favorite', bonus: '+10 Bonus Credits!', isPopular: true, desc: 'Enough credits for a full 15-minute deep private video session.' },
    { id: 'p3', credits: 130, price: 1999, title: 'Cowboy High Roller', bonus: '+30 Bonus Credits!', desc: 'Ideal for 30-minute private calls plus live saloon tipping.' },
    { id: 'p4', credits: 300, price: 3999, title: 'Ultimate Ranch VIP', bonus: '+80 Bonus Credits!', desc: 'Best value for frequent 1-on-1 calls and live stream events.' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold text-cowboy-rose uppercase tracking-widest">
          Transparent Rates
        </span>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Wallet Credit Packages
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand">
          Purchase credits with direct UPI payment (GPay, PhonePe, Paytm, BHIM) and instant screenshot verification. 1 Credit ≈ $1 USD value.
        </p>
      </div>

      {/* Credit Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`western-card p-6 rounded-2xl flex flex-col justify-between relative transition ${
              pkg.isPopular ? 'border-cowboy-gold shadow-glow-gold' : 'border-cowboy-beige/20'
            }`}
          >
            {pkg.isPopular && (
              <span className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-cowboy-gold text-cowboy-dark text-[10px] font-bold uppercase tracking-wider">
                MOST POPULAR
              </span>
            )}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-serif font-bold text-cowboy-cream">{pkg.title}</h3>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-cowboy-rose/20 text-cowboy-rose mt-1">
                  {pkg.bonus}
                </span>
              </div>

              <div>
                <div className="text-3xl font-bold font-serif text-cowboy-gold">₹{pkg.price}</div>
                <div className="text-xs font-semibold text-cowboy-cream mt-1">{pkg.credits} Wallet Credits</div>
              </div>

              <p className="text-xs text-cowboy-sand leading-relaxed">
                {pkg.desc}
              </p>

              <div className="pt-2 border-t border-cowboy-brown/60 text-xs text-cowboy-beige space-y-1.5">
                <div className="flex items-center space-x-2">
                  <Check className="w-3.5 h-3.5 text-cowboy-gold" />
                  <span>Valid for all private video calls</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="w-3.5 h-3.5 text-cowboy-gold" />
                  <span>Valid for live saloon tickets</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check className="w-3.5 h-3.5 text-cowboy-gold" />
                  <span>Credits never expire</span>
                </div>
              </div>
            </div>

            <div className="pt-6">
              <button
                type="button"
                onClick={() => openUpiModal({ amount: pkg.price, credits: pkg.credits })}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
                  pkg.isPopular ? 'gold-button shadow-lg' : 'rose-button'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Buy with UPI (₹{pkg.price})</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Direct UPI Explanation */}
      <div className="p-8 rounded-2xl bg-cowboy-deep border border-cowboy-beige/30 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-cowboy-gold">
            <QrCode className="w-5 h-5" />
            <h4 className="text-base font-serif font-bold text-cowboy-cream">Direct UPI Payment Guarantee</h4>
          </div>
          <p className="text-xs text-cowboy-sand max-w-xl leading-relaxed">
            No credit card forms or foreign exchange fees. Scan our dynamic QR code using any UPI application (Google Pay, PhonePe, Paytm, BHIM) and upload your payment screenshot.
          </p>
        </div>

        <button
          onClick={() => openUpiModal({ amount: 999, credits: 60 })}
          className="px-6 py-3 rounded-xl rose-button text-xs font-bold whitespace-nowrap shadow-md"
        >
          Open UPI Checkout
        </button>
      </div>
    </div>
  );
};

export default Pricing;
