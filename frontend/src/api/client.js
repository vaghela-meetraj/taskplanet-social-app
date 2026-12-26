const rawApiBase =
  import.meta.env.APP_API_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5001/api';

function normalizeApiBase(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  if (!cleaned) return 'http://localhost:5001/api';
  if (!/^(https?:\/\/|\/)/i.test(cleaned)) {
    return `https://${cleaned}`;
  }
  return cleaned;
}

const API_BASE = normalizeApiBase(rawApiBase);

function getStoredToken() {
  return localStorage.getItem('tp_social_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('tp_social_token', token);
  } else {
    localStorage.removeItem('tp_social_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new Error(`Request failed (${response.status}). Check your backend API URL.`);
    }
    throw new Error('Backend returned a non-JSON response. Check your APP_API_URL configuration.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}
