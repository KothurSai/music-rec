const Cache = require('../models/Cache');
const { MOOD_MAP } = require('./textService');
const logger = require('../utils/logger');

// ── Token Cache ────────────────────────────────────────────────
let _token = null;
let _tokenExpiry = 0;

// ── Recent tracks memory (prevent repeats) ────────────────────
const recentTracks = new Map();

const getRecentTracks = (userId) => {
  if (!recentTracks.has(userId)) {
    recentTracks.set(userId, new Set());
  }
  return recentTracks.get(userId);
};

const addToRecentTracks = (userId, trackIds) => {
  const recent = getRecentTracks(userId);

  trackIds.forEach((id) => recent.add(id));

  if (recent.size > 100) {
    const arr = Array.from(recent).slice(-100);
    recentTracks.set(userId, new Set(arr));
  }
};

const clearRecentTracks = (userId) => {
  recentTracks.delete(userId);
};

// ── Get Spotify Token ──────────────────────────────────────────
const getToken = async () => {
  if (_token && Date.now() < _tokenExpiry) return _token;

  const creds = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64');

  logger.debug('Spotify token request...');

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  const data = await res.json();

  if (!res.ok || data.error) {
    throw new Error(`Spotify auth failed: ${JSON.stringify(data)}`);
  }

  _token = data.access_token;
  _tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;

  logger.debug('Spotify token obtained');

  return _token;
};

// ── Helpers ────────────────────────────────────────────────────
const shuffle = (arr) => {
  const a = [...arr];

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
};

const buildQuery = (mood, preferences = {}) => {
  const base = MOOD_MAP[mood]?.keywords?.[0] || 'chill';

  const genre = preferences.genres?.length
    ? preferences.genres[Math.floor(Math.random() * preferences.genres.length)]
    : '';

  return [base, genre].filter(Boolean).slice(0, 2).join(' ').trim();
};

const mapTrack = (t) => ({
  trackId: t.id,
  name: t.name,
  artist: t.artists?.[0]?.name || '',
  album: t.album?.name || '',
  previewUrl: t.preview_url || null,
  imageUrl: t.album?.images?.[1]?.url || t.album?.images?.[0]?.url || null,
  durationMs: t.duration_ms,
  popularity: t.popularity,
  externalUrl: t.external_urls?.spotify || null
});

// ── Spotify Search (FIXED) ─────────────────────────────────────
const searchTracks = async (query, limit = 10, offset = 0) => {
  const token = await getToken();

  const safeLimit = Math.max(1, Math.min(50, parseInt(limit, 10) || 10));
  const safeOffset = Math.max(0, parseInt(offset, 10) || 0);

  const params = new URLSearchParams({
    q: query,
    type: 'track',
    limit: String(safeLimit),
    offset: String(safeOffset)
  });

  const url = `https://api.spotify.com/v1/search?${params.toString()}`;

  logger.debug(`Spotify URL: ${url}`);

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok) {
    const body = await res.text();
    logger.error(`Spotify search failed: ${res.status}`);
    logger.error(`Response: ${body}`);
    throw new Error(`Spotify search failed: ${res.status}`);
  }

  const data = await res.json();

  return (data.tracks?.items || []).map(mapTrack);
};

// ── Similar Songs Based on Likes ───────────────────────────────
const getSimilarTracks = async (likedTracks, count = 5) => {
  if (!likedTracks?.length) return [];

  const artists = [
    ...new Set(likedTracks.map((t) => t.artist).filter(Boolean))
  ].slice(0, 3);

  if (!artists.length) return [];

  const query = artists.slice(0, 2).join(' ');

  try {
    const similar = await searchTracks(
      query,
      count,
      Math.floor(Math.random() * 20)
    );

    const likedIds = new Set(likedTracks.map((t) => t.trackId));

    return similar.filter((t) => !likedIds.has(t.trackId));
  } catch (err) {
    logger.warn(`Similar tracks failed: ${err.message}`);
    return [];
  }
};

// ── Main Recommendations ───────────────────────────────────────
const getRecommendations = async ({
  mood,
  preferences = {},
  likedIds = [],
  dislikedIds = [],
  likedTracks = [],
  userId = 'default',
  count = 10
}) => {
  if (!MOOD_MAP[mood]) mood = 'neutral';

  const query = buildQuery(mood, preferences);

  const randomOffset = Math.floor(Math.random() * 30);

  const cacheKey = `mood:${mood}:${(preferences.genres || [])
    .slice(0, 2)
    .join(',')}:${randomOffset}`;

  let tracks = null;

  // Cache
  try {
    const cached = await Cache.getAndBump(cacheKey);

    if (cached?.tracks?.length) {
      tracks = cached.tracks;
      logger.debug('Cache hit');
    }
  } catch (_) {}

  // Fetch Spotify
  if (!tracks) {
    try {
      const fetchCount = Math.min(count + 5, 50);

      tracks = await searchTracks(query, fetchCount, randomOffset);

      if (tracks.length) {
        await Cache.upsert(cacheKey, tracks);
      }
    } catch (err) {
      logger.warn(`Spotify failed: ${err.message}`);
      tracks = [];
    }
  }

  if (!tracks.length) return [];

  // Remove recent + disliked
  const recent = getRecentTracks(userId);

  let pool = tracks.filter(
    (t) => !recent.has(t.trackId) && !dislikedIds.includes(t.trackId)
  );

  // Ensure enough tracks
  if (pool.length < count) {
    const fallback = tracks.filter(
      (t) => !dislikedIds.includes(t.trackId)
    );

    pool = [...pool, ...fallback.slice(0, count - pool.length)];
  }

  // Boost liked
  const liked = pool.filter((t) => likedIds.includes(t.trackId));
  const rest = pool.filter((t) => !likedIds.includes(t.trackId));

  pool = [...shuffle(liked), ...shuffle(rest)];

  // Add similar songs
  if (likedTracks?.length > 0) {
    try {
      const similar = await getSimilarTracks(likedTracks, 3);

      if (similar.length) {
        pool = [...shuffle(similar), ...pool].slice(0, count);
      }
    } catch (err) {
      logger.warn(`Similar songs failed: ${err.message}`);
    }
  }

  const finalTracks = pool.slice(0, count);

  addToRecentTracks(
    userId,
    finalTracks.map((t) => t.trackId)
  );

  return finalTracks;
};

module.exports = {
  getRecommendations,
  getSimilarTracks,
  clearRecentTracks
};  