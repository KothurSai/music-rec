const { getRecommendations } = require('../services/spotifyService');
const logger = require('../utils/logger');

// GET /api/spotify/recommendations?mood=joy&count=10
exports.recommend = async (req, res) => {
  const mood  = req.query.mood || 'neutral';
  const count = Math.min(Math.floor(parseInt(req.query.count, 10) || 10), 30);

  try {
    const user = req.user;
    const tracks = await getRecommendations({
      mood,
      preferences: user.preferences,
      likedIds:    user.getLikedTrackIds(),
      dislikedIds: user.getDislikedTrackIds(),
      likedTracks: user.getLikedTracks(), // Full track objects for similar songs
      userId:      user._id.toString(),
      count
    });

    logger.info(`Recommendations [${user.email}]: mood=${mood} count=${tracks.length}`);
    res.json({ mood, tracks });
  } catch (err) {
    logger.error('Recommend error:', err);
    res.status(500).json({ message: 'Failed to get recommendations' });
  }
};

// POST /api/spotify/feedback
// Body: { trackId, trackName, artist, action: 'like'|'dislike' }
exports.feedback = async (req, res) => {
  const { trackId, trackName, artist, action } = req.body;
  if (!trackId || !['like', 'dislike'].includes(action))
    return res.status(400).json({ message: 'trackId and action (like|dislike) required' });

  try {
    const user = req.user;
    // Remove any existing feedback for this track, then push new
    user.songFeedback = user.songFeedback.filter(f => f.trackId !== trackId);
    user.songFeedback.push({ trackId, trackName, artist, action });
    // Keep last 500
    if (user.songFeedback.length > 500) user.songFeedback = user.songFeedback.slice(-500);

    // Update liked/disliked arrays
    if (action === 'like') {
      user.likedItems = [...new Set([...user.likedItems, trackId])];
      user.dislikedItems = user.dislikedItems.filter(id => id !== trackId);
    } else {
      user.dislikedItems = [...new Set([...user.dislikedItems, trackId])];
      user.likedItems = user.likedItems.filter(id => id !== trackId);
    }

    await user.save({ validateBeforeSave: false });

    logger.info(`Feedback [${user.email}]: ${action} → ${trackId}`);
    res.json({ message: 'Feedback saved', trackId, action });
  } catch (err) {
    logger.error('Feedback error:', err);
    res.status(500).json({ message: 'Failed to save feedback' });
  }
};
