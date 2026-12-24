import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ShieldCheck, Heart, Award, ArrowRight, Video, Radio, Flame } from 'lucide-react';

export const About = () => {
  return (
    <div className="space-y-20 pb-20">
      {/* Banner */}
      <section className="relative py-24 bg-gradient-to-b from-cowboy-brown/30 via-cowboy-deep to-cowboy-dark border-b border-cowboy-brown/60 text-center">
        <div className="max-w-4xl mx-auto px-4 space-y-4">
          <span className="text-xs font-bold text-cowboy-rose uppercase tracking-widest">
            The Story Behind the Hat
          </span>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-cowboy-cream">
            Meet Sierra Rose
          </h1>
          <p className="text-sm sm:text-base text-cowboy-sand max-w-2xl mx-auto leading-relaxed">
            From childhood horse training on Montana cattle lands to championship rodeo arenas and private digital companionship.
          </p>
        </div>
      </section>

      {/* Main Story Narrative */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="relative space-y-4">
            <div className="rounded-2xl overflow-hidden border-2 border-cowboy-beige/30 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&q=85&w=900"
                alt="Sierra Rose on Ranch"
                className="w-full h-[520px] object-cover"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-cowboy-gold/20 text-cowboy-gold border border-cowboy-gold/40 uppercase">
              Bozeman, Montana
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-cowboy-cream">
              "I Believe in Real Eyes, Honest Talk, and Untamed Spirit."
            </h2>
            <div className="space-y-4 text-xs sm:text-sm text-cowboy-sand leading-relaxed">
              <p>
                I was raised where the pavement ends and the gravel begins. In a world full of algorithms and pretense, authentic intimacy has become the rarest luxury on earth.
              </p>
              <p>
                My platform isn't about generic scripted content or distant social media replies. When we connect over private 1-on-1 video, it's just you and me—sharing laughter, listening to genuine stories, unwinding from the daily grind, and enjoying high-caliber Western company.
              </p>
              <p>
                Whether you want late-night whispers, acoustic guitar melodies by the fireplace, or fascinating rodeo competition secrets, I welcome you to pull up a chair in my saloon.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-cowboy-brown/60 text-center">
              <div>
                <div className="text-2xl font-serif font-bold text-cowboy-gold">420+</div>
                <div className="text-[11px] text-cowboy-sand mt-0.5">Private Calls Completed</div>
              </div>
              <div>
                <div className="text-2xl font-serif font-bold text-cowboy-rose">4.98 ★</div>
                <div className="text-[11px] text-cowboy-sand mt-0.5">Customer Rating</div>
              </div>
              <div>
                <div className="text-2xl font-serif font-bold text-cowboy-cream">100%</div>
                <div className="text-[11px] text-cowboy-sand mt-0.5">Authentic & Live</div>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap gap-4">
              <Link
                to="/video-calls"
                className="px-6 py-3 rounded-xl rose-button text-xs font-bold flex items-center space-x-2"
              >
                <Video className="w-4 h-4" />
                <span>Book 1-on-1 Call</span>
              </Link>
              <Link
                to="/gallery"
                className="px-6 py-3 rounded-xl bg-cowboy-brown/50 hover:bg-cowboy-brown border border-cowboy-beige/30 text-cowboy-cream text-xs font-bold transition"
              >
                View Photo Gallery
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
