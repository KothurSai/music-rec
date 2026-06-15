const logger = require('../utils/logger');

// GET /api/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const user = req.user;
    const moodHistory = user.moodHistory || [];
    const songFeedback = user.songFeedback || [];

    // Summary stats
    const summary = {
      totalSessions: moodHistory.length,
      likedTracks: songFeedback.filter(f => f.action === 'like').length,
      dislikedTracks: songFeedback.filter(f => f.action === 'dislike').length,
      topMood: getTopMood(moodHistory)
    };

    // Mood distribution
    const moodCounts = {};
    moodHistory.forEach(h => {
      moodCounts[h.mood] = (moodCounts[h.mood] || 0) + 1;
    });
    const moodDistribution = Object.entries(moodCounts)
      .map(([mood, count]) => ({
        mood,
        count,
        percentage: moodHistory.length > 0 ? Math.round((count / moodHistory.length) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);

    // Mode usage
    const modeCounts = {};
    moodHistory.forEach(h => {
      modeCounts[h.mode] = (modeCounts[h.mode] || 0) + 1;
    });
    const modeUsage = Object.entries(modeCounts)
      .map(([mode, count]) => ({ mode, count }))
      .sort((a, b) => b.count - a.count);

    // Recent history (last 20)
    const recentHistory = moodHistory
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 20)
      .map(h => ({
        mood: h.mood,
        mode: h.mode,
        score: h.score,
        timestamp: h.timestamp
      }));

    // Top liked tracks
    const likedFeedback = songFeedback.filter(f => f.action === 'like');
    const trackCounts = {};
    likedFeedback.forEach(f => {
      const key = `${f.trackName}|${f.artist}`;
      trackCounts[key] = (trackCounts[key] || 0) + 1;
    });
    const topTracks = Object.entries(trackCounts)
      .map(([key, count]) => {
        const [trackName, artist] = key.split('|');
        return { trackName, artist, count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    logger.info(`Analytics [${user.email}]: sessions=${summary.totalSessions}, liked=${summary.likedTracks}`);

    res.json({
      summary,
      moodDistribution,
      modeUsage,
      recentHistory,
      topTracks
    });
  } catch (err) {
    logger.error('Analytics error:', err);
    res.status(500).json({ message: 'Failed to get analytics' });
  }
};

function getTopMood(moodHistory) {
  if (!moodHistory.length) return null;
  
  const counts = {};
  moodHistory.forEach(h => {
    counts[h.mood] = (counts[h.mood] || 0) + 1;
  });
  
  let topMood = null;
  let maxCount = 0;
  Object.entries(counts).forEach(([mood, count]) => {
    if (count > maxCount) {
      maxCount = count;
      topMood = mood;
    }
  });
  
  return topMood;
}