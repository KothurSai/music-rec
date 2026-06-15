const Cache = require('../models/Cache');
const logger = require('../utils/logger');

// Mock tracks for demo (replace with real data when available)
const mockTracks = [
  { trackId: '1', name: 'Happy Song', artist: 'Artist A', album: 'Album 1', imageUrl: '', externalUrl: '' },
  { trackId: '2', name: 'Joyful Tune', artist: 'Artist B', album: 'Album 2', imageUrl: '', externalUrl: '' },
  { trackId: '3', name: 'Sad Melody', artist: 'Artist C', album: 'Album 3', imageUrl: '', externalUrl: '' },
  { trackId: '4', name: 'Angry Beat', artist: 'Artist D', album: 'Album 4', imageUrl: '', externalUrl: '' },
  { trackId: '5', name: 'Calm Waves', artist: 'Artist E', album: 'Album 5', imageUrl: '', externalUrl: '' },
];

const generatePlaylist = async (mood, userPreferences = {}) => {
  const cacheKey = `playlist:${mood}`;

  // Try cache first
  let cached = await Cache.findOne({ key: cacheKey });
  if (cached && cached.tracks.length > 0) {
    cached.hitCount += 1;
    await cached.save();
    return shuffleArray(cached.tracks.slice(0, 10)); // Return up to 10 tracks
  }

  // Generate mock playlist
  let tracks = mockTracks.filter(t => t.name.toLowerCase().includes(mood.toLowerCase()) || true); // Simple filter
  if (tracks.length < 5) tracks = mockTracks; // Fallback

  // Apply user preferences (genres, languages) - mock weighting
  if (userPreferences.genres && userPreferences.genres.length > 0) {
    tracks = tracks.filter(t => userPreferences.genres.some(g => t.album.toLowerCase().includes(g.toLowerCase())));
  }

  tracks = shuffleArray(tracks).slice(0, 10);

  // Save to cache
  await Cache.findOneAndUpdate(
    { key: cacheKey },
    { tracks, hitCount: 1 },
    { upsert: true, new: true }
  );

  logger.info(`Generated playlist for mood: ${mood}`);
  return tracks;
};

const shuffleArray = (array) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

module.exports = { generatePlaylist };