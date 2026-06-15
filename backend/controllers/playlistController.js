const { generatePlaylist } = require('../services/playlistService');
const logger = require('../utils/logger');

exports.generate = async (req, res) => {
  const { mood } = req.query;
  if (!mood) return res.status(400).json({ message: 'Mood query param required' });

  try {
    const tracks = await generatePlaylist(mood, req.user.preferences);

    // Save to user playlists
    req.user.playlists.push({ mood, tracks });
    if (req.user.playlists.length > 10) req.user.playlists.shift(); // Keep last 10
    await req.user.save({ validateBeforeSave: false });

    logger.info(`Playlist generated [${req.user.email}]: ${mood} (${tracks.length} tracks)`);
    res.json({ mood, tracks, createdAt: new Date() });
  } catch (err) {
    logger.error('Playlist generate error:', err);
    res.status(500).json({ message: 'Playlist generation failed' });
  }
};