const logger = require('../utils/logger');

exports.getHistory = async (req, res) => {
  try {
    const history = req.user.moodHistory.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    res.json({ history });
  } catch (err) {
    logger.error('History fetch error:', err);
    res.status(500).json({ message: 'Failed to fetch history' });
  }
};