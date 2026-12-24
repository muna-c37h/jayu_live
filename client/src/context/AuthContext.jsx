import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('jazz_token') || localStorage.getItem('jayu_token') || localStorage.getItem('sr_token') || null);
  const [loading, setLoading] = useState(true);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [upiModalDefaults, setUpiModalDefaults] = useState({ amount: 200, bookingId: '' });

  // Fetch current user on mount or token change
  const fetchMe = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.user);
      }
    } catch (err) {
      console.warn('Auth token expired or invalid:', err.message);
      localStorage.removeItem('jazz_token');
      localStorage.removeItem('jayu_token');
      localStorage.removeItem('sr_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, [token]);

  // Login
  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      localStorage.setItem('jazz_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
  };

  // Register
  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.data.success) {
      localStorage.setItem('jazz_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
  };

  // Logout
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {}
    localStorage.removeItem('jayu_token');
    localStorage.removeItem('sr_token');
    setToken(null);
    setUser(null);
  };

  // UPI Modal controls
  const openUpiModal = (defaults = {}) => {
    setUpiModalDefaults({
      amount: defaults.amount || 200,
      bookingId: defaults.bookingId || '',
    });
    setIsUpiModalOpen(true);
  };

  const closeUpiModal = () => {
    setIsUpiModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser: fetchMe,
        isUpiModalOpen,
        upiModalDefaults,
        openUpiModal,
        closeUpiModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
