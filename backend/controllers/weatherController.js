const { fetchWeatherMood } = require('../services/weatherService');
const logger = require('../utils/logger');

exports.analyze = async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);

  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180)
    return res.status(400).json({ message: 'Valid lat and lon query params required' });

  try {
    const result = await fetchWeatherMood(lat, lon);

    req.user.moodHistory.push({
      mode: 'weather',
      mood: result.mood,
      score: result.score,
      metadata: { city: result.weather.city, description: result.weather.description, temp: result.weather.temp }
    });
    if (req.user.moodHistory.length > 100) req.user.moodHistory.shift();
    await req.user.save({ validateBeforeSave: false });

    logger.info(`Weather analysis [${req.user.email}]: ${result.mood} @ ${result.weather.city}`);
    res.json(result);
  } catch (err) {
    logger.error('Weather analyze error:', err);
    res.status(502).json({ message: err.message || 'Weather fetch failed' });
  }
};
