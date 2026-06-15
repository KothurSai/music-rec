const { analyzeText } = require('../services/textService');
const User = require('../models/User');
const logger = require('../utils/logger');

exports.analyze = async (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== 'string' || text.trim().length < 3)
    return res.status(400).json({ message: 'text is required (min 3 chars)' });

  try {
    const result = await analyzeText(text.trim());

    // Persist mood history
    req.user.moodHistory.push({
      mode: 'text',
      mood: result.mood,
      score: result.score,
      metadata: { inputLength: text.length }
    });
    // Keep last 100 entries
    if (req.user.moodHistory.length > 100) req.user.moodHistory.shift();
    await req.user.save({ validateBeforeSave: false });

    logger.info(`Text analysis [${req.user.email}]: ${result.mood} (${result.score})`);
    res.json(result);
  } catch (err) {
    logger.error('Text analyze error:', err);
    res.status(500).json({ message: 'Analysis failed' });
  }
};
