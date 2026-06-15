const BASE = '';

// ── Token helpers ─────────────────────────────────────────────
export const getToken = () => localStorage.getItem('accessToken');
export const setTokens = (access, refresh) => {
  localStorage.setItem('accessToken', access);
  localStorage.setItem('refreshToken', refresh);
};
export const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

// ── Core fetch with auto-refresh ──────────────────────────────
let refreshing = null;

const apiFetch = async (path, opts = {}) => {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...opts.headers };
  let res = await fetch(`${BASE}${path}`, { ...opts, headers });

  // 401 → try refresh once
  if (res.status === 401 && localStorage.getItem('refreshToken')) {
    if (!refreshing) {
      refreshing = fetch(`${BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') })
      }).then(r => r.json()).finally(() => { refreshing = null; });
    }
    const data = await refreshing;
    if (data.accessToken) {
      setTokens(data.accessToken, data.refreshToken);
      headers.Authorization = `Bearer ${data.accessToken}`;
      res = await fetch(`${BASE}${path}`, { ...opts, headers });
    }
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || `HTTP ${res.status}`);
  return body;
};

// ── Auth ──────────────────────────────────────────────────────
export const signup = (name, email, password) =>
  apiFetch('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) });

export const login = (email, password) =>
  apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const logout = (refreshToken) =>
  apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });

export const saveOnboarding = (languages, genres) =>
  apiFetch('/api/auth/onboarding', { method: 'PUT', body: JSON.stringify({ languages, genres }) });

export const getProfile = () => apiFetch('/api/auth/profile');

// ── Modes ─────────────────────────────────────────────────────
export const analyzeText = (text) =>
  apiFetch('/api/text/analyze', { method: 'POST', body: JSON.stringify({ text }) });

export const analyzeEmotion = (frames) =>
  apiFetch('/api/emotion/analyze', { method: 'POST', body: JSON.stringify({ frames }) });

export const analyzeWeather = (lat, lon) =>
  apiFetch(`/api/weather/analyze?lat=${lat}&lon=${lon}`);

export const analyzeCombine = (payload) =>
  apiFetch('/api/combine', { method: 'POST', body: JSON.stringify(payload) });

// ── Spotify ───────────────────────────────────────────────────
export const getRecommendations = (mood, count = 10) =>
  apiFetch(`/api/spotify/recommendations?mood=${mood}&count=${count}`);

export const sendFeedback = (trackId, trackName, artist, action) =>
  apiFetch('/api/spotify/feedback', { method: 'POST', body: JSON.stringify({ trackId, trackName, artist, action }) });

// ── Analytics ─────────────────────────────────────────────────
export const getAnalytics = () => apiFetch('/api/analytics');
