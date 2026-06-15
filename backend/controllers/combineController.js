const { combine } = require('../services/combineService');
const logger = require('../utils/logger');

// POST /api/combine
// Body: { text?, emotion?, weather?, count? }
// Each: { mood: string, score: number }
exports.analyze = async (req, res) => {
  const { text, emotion, weather, count } = req.body;

  if (!text && !emotion && !weather)
    return res.status(400).json({ message: 'At least one of text, emotion, weather required' });

  try {
    const user = req.user;
    const result = await combine({
      text, emotion, weather,
      preferences: user.preferences,
      likedIds:    user.getLikedTrackIds(),
      dislikedIds: user.getDislikedTrackIds(),
      count:       Math.min(parseInt(count) || 10, 30)
    });

    user.moodHistory.push({
      mode: 'combination',
      mood: result.mood,
      score: result.confidence,
      metadata: {
        sources: {
          text:    text    ? { mood: text.mood,    score: text.score }    : null,
          emotion: emotion ? { mood: emotion.mood, score: emotion.score } : null,
          weather: weather ? { mood: weather.mood, score: weather.score } : null
        }
      }
    });
    if (user.moodHistory.length > 100) user.moodHistory.shift();
    await user.save({ validateBeforeSave: false });

    logger.info(`Combination [${user.email}]: ${result.mood} (${result.confidence})`);
    res.json(result);
  } catch (err) {
    logger.error('Combine error:', err);
    res.status(err.message.includes('required') ? 400 : 500).json({ message: err.message });
  }
};
