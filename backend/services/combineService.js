const { MOOD_MAP } = require('./textService');
const { getRecommendations } = require('./spotifyService');
const logger = require('../utils/logger');

// Weights: text=0.4, emotion=0.4, weather=0.2
const WEIGHTS = { text: 0.4, emotion: 0.4, weather: 0.2 };

// All moods as ordered vector for blending
const MOODS = ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'neutral'];

// Mood → numeric index vector (1-hot)
const moodVector = (mood) => MOODS.map(m => (m === mood ? 1 : 0));

/**
 * Weighted blend of mood vectors → pick highest scoring mood
 * inputs: [{ mood, score, weight }]
 */
const blendMoods = (inputs) => {
  const totals = new Array(MOODS.length).fill(0);

  for (const { mood, score, weight } of inputs) {
    const safeMood = MOOD_MAP[mood] ? mood : 'neutral';
    const vec = moodVector(safeMood);
    const w = (score || 0.5) * weight;
    vec.forEach((v, i) => { totals[i] += v * w; });
  }

  const max = Math.max(...totals);
  const idx = totals.indexOf(max);
  const finalMood = MOODS[idx];
  // Normalised confidence: winning weight / total weight used
  const totalWeight = inputs.reduce((s, i) => s + i.weight, 0) || 1;
  const confidence = parseFloat((max / totalWeight).toFixed(3));

  return { mood: finalMood, confidence };
};

/**
 * combine({ text, emotion, weather, preferences, likedIds, dislikedIds, count })
 *
 * Each of text / emotion / weather is optional but at least one required.
 * Shape: { mood: string, score: number }
 *
 * Returns: { mood, confidence, sources, tracks }
 */
const combine = async ({ text, emotion, weather, preferences, likedIds, dislikedIds, count = 10 }) => {
  const inputs = [];

  if (text?.mood)    inputs.push({ mood: text.mood,    score: text.score    ?? 0.5, weight: WEIGHTS.text });
  if (emotion?.mood) inputs.push({ mood: emotion.mood, score: emotion.score ?? 0.5, weight: WEIGHTS.emotion });
  if (weather?.mood) inputs.push({ mood: weather.mood, score: weather.score ?? 0.5, weight: WEIGHTS.weather });

  if (!inputs.length) throw new Error('At least one mode result required');

  const { mood, confidence } = blendMoods(inputs);

  logger.debug(`Combination blend → ${mood} (confidence: ${confidence})`);

  const tracks = await getRecommendations({ mood, preferences, likedIds, dislikedIds, count });

  return {
    mood,
    confidence,
    sources: {
      text:    text    ? { mood: text.mood,    score: text.score,    weight: WEIGHTS.text }    : null,
      emotion: emotion ? { mood: emotion.mood, score: emotion.score, weight: WEIGHTS.emotion } : null,
      weather: weather ? { mood: weather.mood, score: weather.score, weight: WEIGHTS.weather } : null
    },
    tracks
  };
};

module.exports = { combine };
