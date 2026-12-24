import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';

export const PrivacyShield = ({ children, isCalling = true }) => {
  const [isScreenProtected, setIsScreenProtected] = useState(false);

  useEffect(() => {
    if (!isCalling) return;

    const handleWindowBlur = () => {
      setIsScreenProtected(true);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('Privacy Protected').catch(() => {});
      }
    };

    const handleWindowFocus = () => {
      setIsScreenProtected(false);
    };

    const handleVisibilityChange = () => {
      setIsScreenProtected(document.hidden);
    };

    const handleKeyDown = (e) => {
      if (
        e.key === 'PrintScreen' ||
        e.keyCode === 44 ||
        e.code === 'PrintScreen' ||
        (e.ctrlKey && ['p', 'P', 's', 'S'].includes(e.key)) ||
        (e.metaKey && ['p', 'P', 's', 'S'].includes(e.key)) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        e.stopPropagation();
        setIsScreenProtected(true);
        setTimeout(() => setIsScreenProtected(false), 2000);
        return false;
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [isCalling]);

  return (
    <div className="relative select-none no-capture" onContextMenu={(e) => e.preventDefault()}>
      <div
        className={
          isScreenProtected
            ? 'opacity-0 invisible filter blur-3xl pointer-events-none transition-all duration-75'
            : 'opacity-100 visible transition-all duration-150'
        }
      >
        {children}
      </div>

      {isScreenProtected && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-5 text-center space-y-2.5 rounded-2xl border border-dark-700">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/40 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">Privacy Shield Active</h3>
          <p className="text-xs text-rose-300">Return to app to resume video.</p>
        </div>
      )}
    </div>
  );
};

export default PrivacyShield;
