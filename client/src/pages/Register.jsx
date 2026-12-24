import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, Phone, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';

export const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('client');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const createdUser = await register({ name, email, phone, password, role });
      confetti({
        particleCount: 60,
        spread: 55,
        origin: { y: 0.7 },
        colors: ['#EC4899', '#8B5CF6', '#FFFFFF'],
      });

      if (createdUser.role === 'model' || createdUser.role === 'admin' || createdUser.role === 'host') {
        navigate('/host');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80dvh] flex items-center justify-center px-3.5 py-6">
      <div className="w-full glass-card p-5 rounded-2xl border border-dark-750 space-y-4">
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 mx-auto rounded-xl bg-gradient-to-br from-brand-pink to-brand-purple flex items-center justify-center text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-white">Sign Up</h1>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('client')}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                role === 'client'
                  ? 'border-brand-purple bg-brand-purple/20 text-white'
                  : 'border-dark-700 bg-dark-950 text-slate-400'
              }`}
            >
              Client
            </button>
            <button
              type="button"
              onClick={() => setRole('model')}
              className={`py-2.5 rounded-xl text-xs font-bold border ${
                role === 'model'
                  ? 'border-brand-pink bg-brand-pink/20 text-brand-pink'
                  : 'border-dark-700 bg-dark-950 text-slate-400'
              }`}
            >
              Host
            </button>
          </div>

          <div className="relative">
            <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
            />
          </div>

          <div className="relative">
            <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
            />
          </div>

          <div className="relative">
            <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (Optional)"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
            />
          </div>

          <p className="text-[11px] text-slate-400 text-center">18+ only. By signing up you agree to Terms.</p>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <span>{loading ? 'Creating...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-slate-400">
          Have an account?{' '}
          <Link to="/login" className="text-brand-pink font-semibold">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
