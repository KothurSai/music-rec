const { aggregateFrames } = require('../services/emotionService');
const logger = require('../utils/logger');

exports.analyze = async (req, res) => {
  const { frames } = req.body;

  if (!Array.isArray(frames) || frames.length === 0)
    return res.status(400).json({ message: 'frames array required' });

  try {
    const result = aggregateFrames(frames);

    req.user.moodHistory.push({
      mode: 'emotion',
      mood: result.mood,
      score: result.score,
      metadata: { frameCount: result.frameCount }
    });
    if (req.user.moodHistory.length > 100) req.user.moodHistory.shift();
    await req.user.save({ validateBeforeSave: false });

    logger.info(`Emotion analysis [${req.user.email}]: ${result.mood} (${result.score})`);
    res.json(result);
  } catch (err) {
    logger.error('Emotion analyze error:', err);
    res.status(400).json({ message: err.message || 'Analysis failed' });
  }
};
