import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Shield, Award, Check, Sparkles, ArrowRight, QrCode } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const Membership = () => {
  const { user, walletBalance, subscription, refreshUser, openUpiModal } = useAuth();
  const navigate = useNavigate();
  const [subscribingSlug, setSubscribingSlug] = useState(null);
  const [message, setMessage] = useState('');

  const plans = [
    {
      name: 'Bronze Wrangler',
      slug: 'bronze',
      price: 499,
      creditsUsd: 19,
      bonusCredits: 5,
      discount: '5% Off',
      badgeColor: '#D5B99A',
      icon: Shield,
      perks: [
        'Access to selected monthly live saloon hangouts',
        '5 Complimentary wallet credits every month',
        '5% Member discount on all private video calls',
        'Exclusive access to private photo gallery',
        'Priority customer support',
      ],
    },
    {
      name: 'Silver Cattleman',
      slug: 'silver',
      price: 999,
      creditsUsd: 49,
      bonusCredits: 20,
      discount: '12% Off',
      badgeColor: '#B87980',
      icon: Award,
      isPopular: true,
      perks: [
        'Guaranteed free entry to all weekly live streams',
        '20 Complimentary wallet credits every month',
        '12% Member discount on all private video calls',
        'Priority booking slot reservations ahead of guests',
        'Silver VIP badge in all live chat rooms',
        'Direct DM message replies from Sierra',
      ],
    },
    {
      name: 'Gold Ranch Baron',
      slug: 'gold',
      price: 1999,
      creditsUsd: 99,
      bonusCredits: 50,
      discount: '20% Off',
      badgeColor: '#C59B27',
      icon: Crown,
      perks: [
        'Unlimited VIP free access to EVERY live session',
        '50 Complimentary wallet credits every month',
        '20% Huge discount on all private 1-on-1 video calls',
        'Highest priority booking slots (anytime requested)',
        'Exclusive gold crown badge & spotlight in live saloon',
        'Personal birthday video shoutout from Sierra',
        'Private concierge support channel',
      ],
    },
  ];

  const handleSubscribe = async (plan) => {
    if (!user) {
      navigate('/login?redirect=/membership');
      return;
    }

    if (walletBalance < plan.creditsUsd) {
      openUpiModal({
        amount: plan.price,
        credits: plan.creditsUsd,
        purpose: 'membership',
        purposeRefId: plan.slug,
      });
      return;
    }

    setSubscribingSlug(plan.slug);
    try {
      const res = await api.post('/memberships/subscribe', { planSlug: plan.slug });
      if (res.data.success) {
        setMessage(res.data.message);
        refreshUser();
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#D5B99A', '#C59B27', '#B87980'],
        });
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Subscription failed');
    } finally {
      setSubscribingSlug(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold bg-cowboy-gold/20 text-cowboy-gold border border-cowboy-gold/40 uppercase">
          <Crown className="w-3.5 h-3.5" />
          <span>VIP Western Society</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-cowboy-cream">
          Choose Your Membership Tier
        </h1>
        <p className="text-xs sm:text-sm text-cowboy-sand">
          Elevate your relationship with Sierra Rose. Enjoy guaranteed complimentary monthly credits, discounts on private calls, and unrestricted saloon access.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs text-center max-w-lg mx-auto">
          {message}
        </div>
      )}

      {/* Plans Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => {
          const IconComponent = plan.icon;
          const isActivePlan = subscription && subscription.slug === plan.slug;

          return (
            <div
              key={plan.slug}
              className={`western-card p-8 rounded-3xl flex flex-col justify-between relative transition ${
                plan.isPopular ? 'border-cowboy-rose shadow-glow-rose' : 'border-cowboy-beige/20'
              }`}
            >
              {plan.isPopular && (
                <span className="absolute -top-3.5 right-8 px-3 py-1 rounded-full bg-cowboy-rose text-white text-[10px] font-bold uppercase tracking-wider shadow-md">
                  MOST POPULAR
                </span>
              )}

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-cowboy-brown/50 border border-cowboy-beige/30 text-cowboy-gold">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-cowboy-rose px-2.5 py-1 rounded-full bg-cowboy-rose/20 border border-cowboy-rose/40">
                    {plan.discount}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-serif font-bold text-cowboy-cream">{plan.name}</h3>
                  <div className="mt-3 flex items-baseline space-x-1">
                    <span className="text-4xl font-bold font-serif text-cowboy-gold">₹{plan.price}</span>
                    <span className="text-xs text-cowboy-sand">/ Month</span>
                  </div>
                  <div className="text-xs text-cowboy-beige font-mono mt-1">
                    (or {plan.creditsUsd} Credits • Includes +{plan.bonusCredits} Bonus Cr)
                  </div>
                </div>

                <div className="pt-4 border-t border-cowboy-brown/60 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cowboy-sand">
                    Membership Perks:
                  </span>
                  <ul className="space-y-2.5 text-xs text-cowboy-cream">
                    {plan.perks.map((perk, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <Check className="w-4 h-4 text-cowboy-gold flex-shrink-0 mt-0.5" />
                        <span className="leading-tight">{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-8">
                {isActivePlan ? (
                  <div className="w-full py-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-center text-xs font-bold">
                    ✓ Active Membership
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={subscribingSlug === plan.slug}
                    onClick={() => handleSubscribe(plan)}
                    className={`w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-lg transition ${
                      plan.isPopular ? 'rose-button' : 'gold-button'
                    }`}
                  >
                    {subscribingSlug === plan.slug ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Subscribe with UPI / Credits</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Membership;
