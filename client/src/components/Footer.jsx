import React from 'react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="bg-dark-950 border-t border-dark-850 text-slate-500 text-[11px] px-4 py-4 mb-16 text-center space-y-2">
      <div className="flex items-center justify-center space-x-4">
        <Link to="/terms" className="hover:text-slate-300">Terms</Link>
        <span>•</span>
        <Link to="/privacy" className="hover:text-slate-300">Privacy</Link>
        <span>•</span>
        <Link to="/refund-policy" className="hover:text-slate-300">Refund</Link>
      </div>
      <p>© {new Date().getFullYear()} Jazz • 18+ Only</p>
    </footer>
  );
};

export default Footer;
