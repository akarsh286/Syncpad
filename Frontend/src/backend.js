export const backendUrl = import.meta.env.VITE_BACKEND_URL ||
  (import.meta.env.PROD ? 'https://syncpad-rbn6.onrender.com' : 'http://localhost:5000');
