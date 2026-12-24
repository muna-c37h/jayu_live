import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Video,
  MessageSquare,
  Users,
  Calendar,
  User,
  LogOut,
  Menu,
  X,
  Sparkles,
  Shield,
  Layers,
  Image as ImageIcon,
  Home as HomeIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { hostUnreadCount } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host');

  return (
    <>
      {/* Mobile App Top Bar */}
      <nav className="sticky top-0 z-40 bg-dark-900/95 backdrop-blur-md border-b border-dark-750 px-3.5 h-14 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-pink to-brand-purple p-0.5 shadow-glow-dual">
            <div className="w-full h-full bg-dark-900 rounded-[9px] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-brand-pink" />
            </div>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-base font-extrabold tracking-tight text-white">JAYU</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-brand-pink/20 text-brand-pink border border-brand-pink/30">
              20
            </span>
          </div>
        </Link>

        {/* Right Quick Actions */}
        <div className="flex items-center space-x-1.5">
          {user ? (
            <>
              <Link
                to="/private-chat"
                onClick={() => setMenuOpen(false)}
                className={`relative p-2 rounded-xl border transition ${
                  location.pathname === '/private-chat'
                    ? 'bg-brand-pink/20 border-brand-pink/40 text-brand-pink'
                    : 'bg-dark-850 border-dark-750 text-slate-300'
                }`}
                aria-label="Private Chat"
              >
                <MessageSquare className="w-4 h-4" />
                {isModel && hostUnreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-brand-pink text-white text-[9px] font-black flex items-center justify-center ring-2 ring-dark-900">
                    {hostUnreadCount > 99 ? '99+' : hostUnreadCount}
                  </span>
                )}
              </Link>

              <Link
                to={isModel ? '/' : '/dashboard'}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ${
                  location.pathname === '/dashboard' ||
                  location.pathname === '/host' ||
                  (isModel && (location.pathname === '/' || location.pathname === '/edit' || location.pathname === '/lounge'))
                    ? 'bg-brand-purple/20 border-brand-purple/50 text-white'
                    : 'bg-dark-850 border-dark-750 text-slate-200'
                }`}
              >
                <img
                  src={
                    user.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
                  }
                  alt={user.name}
                  className="w-5 h-5 rounded-full object-cover"
                />
                <span className="max-w-[70px] truncate">{isModel ? 'Jayu' : 'Bookings'}</span>
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="btn-primary px-3.5 py-1.5 rounded-xl text-xs font-bold"
            >
              Login
            </Link>
          )}

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-xl bg-dark-850 text-slate-300 border border-dark-750"
            aria-label="Menu"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Slide-Down Compact Menu */}
      {menuOpen && (
        <div className="fixed inset-x-0 top-14 z-50 max-w-[430px] mx-auto bg-dark-900/98 backdrop-blur-xl border-b border-dark-750 p-3 space-y-1.5 shadow-2xl">
          {[
            ...(isModel
              ? [
                  { label: 'Home (Bookings)', path: '/', icon: Calendar },
                  { label: 'Edit Website', path: '/edit', icon: Shield },
                  { label: 'Lounge Chat', path: '/lounge', icon: Users },
                  { label: 'Preview Public Home', path: '/preview', icon: HomeIcon },
                  { label: 'Private Chat', path: '/private-chat', icon: MessageSquare },
                ]
              : [
                  { label: 'Home', path: '/', icon: HomeIcon },
                  { label: 'Rates', path: '/services', icon: Layers },
                  { label: 'Book Session', path: '/book', icon: Video },
                  { label: 'Gallery', path: '/gallery', icon: ImageIcon },
                  { label: 'Public Lounge', path: '/chat', icon: Users },
                  ...(user
                    ? [
                        { label: 'Private Chat', path: '/private-chat', icon: MessageSquare },
                        { label: 'My Bookings', path: '/dashboard', icon: Calendar },
                      ]
                    : []),
                ]),
          ].map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active ? 'bg-brand-pink/15 text-brand-pink' : 'text-slate-200 hover:bg-dark-850'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-2 border-t border-dark-800">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="text-center py-2.5 rounded-xl text-xs font-semibold text-white bg-dark-850 border border-dark-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary text-center py-2.5 rounded-xl text-xs font-bold"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Tab Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-dark-900/95 backdrop-blur-lg border-t border-dark-750 px-2 pt-1.5 safe-bottom flex items-center justify-around shadow-glass">
        {isModel ? (
          <>
            <Link
              to="/"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/' || location.pathname === '/host' || location.pathname === '/admin'
                  ? 'text-brand-pink'
                  : 'text-slate-400'
              }`}
            >
              <Calendar className="w-5 h-5 mb-0.5" />
              <span>Bookings</span>
            </Link>

            <Link
              to="/edit"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/edit' || location.pathname === '/host/edit'
                  ? 'text-brand-pink'
                  : 'text-slate-400'
              }`}
            >
              <Shield className="w-5 h-5 mb-0.5" />
              <span>Edit Site</span>
            </Link>

            <Link to="/lounge" className="flex flex-col items-center -mt-5 px-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-brand-pink to-brand-purple flex items-center justify-center shadow-glow-dual text-white ring-4 ring-dark-900">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-white mt-0.5">Lounge</span>
            </Link>

            <Link
              to="/private-chat"
              className={`relative flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/private-chat' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <div className="relative">
                <MessageSquare className="w-5 h-5 mb-0.5" />
                {hostUnreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-brand-pink text-white text-[9px] font-black flex items-center justify-center ring-2 ring-dark-900">
                    {hostUnreadCount > 99 ? '99+' : hostUnreadCount}
                  </span>
                )}
              </div>
              <span>Messages</span>
            </Link>

            <Link
              to="/preview"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/preview' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <HomeIcon className="w-5 h-5 mb-0.5" />
              <span>Site</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              to="/"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <HomeIcon className="w-5 h-5 mb-0.5" />
              <span>Home</span>
            </Link>

            <Link
              to="/services"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/services' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <Layers className="w-5 h-5 mb-0.5" />
              <span>Rates</span>
            </Link>

            <Link to="/book" className="flex flex-col items-center -mt-5 px-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-brand-pink to-brand-purple flex items-center justify-center shadow-glow-dual text-white ring-4 ring-dark-900">
                <Video className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-white mt-0.5">Book</span>
            </Link>

            <Link
              to="/gallery"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/gallery' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <ImageIcon className="w-5 h-5 mb-0.5" />
              <span>Photos</span>
            </Link>

            <Link
              to="/chat"
              className={`flex flex-col items-center py-1 px-3 rounded-lg text-[10px] font-semibold transition ${
                location.pathname === '/chat' ? 'text-brand-pink' : 'text-slate-400'
              }`}
            >
              <Users className="w-5 h-5 mb-0.5" />
              <span>Lounge</span>
            </Link>
          </>
        )}
      </div>
    </>
  );
};

export default Navbar;
