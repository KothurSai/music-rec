// Emotion mode: TF.js + FER runs CLIENT-SIDE (browser).
// Browser captures ~5s webcam frames, runs FER model, sends array of
// per-frame top predictions here: { frames: [{emotion, score}, ...] }

const { MOOD_MAP } = require('./textService');
const logger = require('../utils/logger');

const FER_ALIAS = {
  happy:    'joy',
  sad:      'sadness',
  angry:    'anger',
  fearful:  'fear',
  surprised:'surprise',
  disgusted:'disgust',
  neutral:  'neutral'
};

/**
 * frames: [{emotion: string, score: number}]  — one top-prediction per frame
 * Returns: { mood, score, distribution, frameCount, audioFeatures, keywords }
 */
const aggregateFrames = (frames) => {
  if (!Array.isArray(frames) || frames.length === 0)
    throw new Error('frames array required');

  const totals = {};
  for (const f of frames) {
    const key = FER_ALIAS[(f?.emotion || '').toLowerCase()] || 'neutral';
    totals[key] = (totals[key] || 0) + (parseFloat(f?.score) || 0);
  }

  const sum = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const distribution = {};
  for (const [k, v] of Object.entries(totals))
    distribution[k] = parseFloat((v / sum).toFixed(3));

  const [mood, score] = Object.entries(distribution)
    .sort((a, b) => b[1] - a[1])[0];

  const safeMood = MOOD_MAP[mood] ? mood : 'neutral';
  const { valence, energy, keywords } = MOOD_MAP[safeMood];

  logger.debug(`Emotion aggregated: ${safeMood} (${score}) over ${frames.length} frames`);

  return {
    mood: safeMood,
    score: parseFloat(score.toFixed(3)),
    distribution,
    frameCount: frames.length,
    audioFeatures: { valence, energy },
    keywords: keywords[0]
  };
};

module.exports = { aggregateFrames };
