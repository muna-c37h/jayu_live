const PRODUCTION_BACKEND_URL = 'https://jayu-backend.onrender.com';

const rawApiUrl = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? PRODUCTION_BACKEND_URL : '')
)
  .trim()
  .replace(/\/+$/, '');

// Accept either "https://jayu-backend.onrender.com" or "https://jayu-backend.onrender.com/api"
export const API_ORIGIN = rawApiUrl.replace(/\/api$/i, '');

export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

export const SOCKET_URL =
  API_ORIGIN || (typeof window !== 'undefined' ? window.location.origin : '/');

export const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
};
