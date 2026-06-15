const logger = require('../utils/logger');

// Mood → Spotify audio features + search keywords
const MOOD_MAP = {
  joy:      { valence: [0.7, 1.0], energy: [0.6, 1.0], keywords: ['happy upbeat feel good'] },
  sadness:  { valence: [0.0, 0.35], energy: [0.0, 0.4], keywords: ['sad melancholy heartbreak'] },
  anger:    { valence: [0.1, 0.4], energy: [0.7, 1.0], keywords: ['intense aggressive powerful'] },
  fear:     { valence: [0.1, 0.4], energy: [0.4, 0.7], keywords: ['dark atmospheric tense'] },
  surprise: { valence: [0.5, 0.8], energy: [0.6, 1.0], keywords: ['energetic dynamic exciting'] },
  disgust:  { valence: [0.1, 0.4], energy: [0.4, 0.7], keywords: ['dark moody alternative'] },
  neutral:  { valence: [0.4, 0.6], energy: [0.3, 0.6], keywords: ['chill ambient focus'] }
};

// Label mapping from roberta-base-go_emotions model outputs
const LABEL_MAP = {
  "LABEL_0": "neutral", // admiration -> neutral
  "LABEL_1": "joy", // amusement
  "LABEL_2": "anger",
  "LABEL_3": "anger", // annoyance
  "LABEL_4": "neutral", // approval
  "LABEL_5": "neutral", // caring
  "LABEL_6": "neutral", // confusion
  "LABEL_7": "neutral", // curiosity
  "LABEL_8": "neutral", // desire
  "LABEL_9": "sadness", // disappointment
  "LABEL_10": "neutral", // disapproval
  "LABEL_11": "disgust",
  "LABEL_12": "neutral", // embarrassment
  "LABEL_13": "joy", // excitement
  "LABEL_14": "fear",
  "LABEL_15": "neutral", // gratitude
  "LABEL_16": "sadness", // grief
  "LABEL_17": "joy",
  "LABEL_18": "joy", // love
  "LABEL_19": "fear", // nervousness
  "LABEL_20": "joy", // optimism
  "LABEL_21": "neutral", // pride
  "LABEL_22": "neutral", // realization
  "LABEL_23": "neutral", // relief
  "LABEL_24": "sadness", // remorse
  "LABEL_25": "sadness",
  "LABEL_26": "surprise",
  "LABEL_27": "neutral"
};

// Label aliases from DistilBERT emotion model
const LABEL_ALIAS = {
  love: 'joy', happiness: 'joy', happy: 'joy', optimism: 'joy',
  sadness: 'sadness', sad: 'sadness',
  anger: 'anger', angry: 'anger',
  fear: 'fear', scared: 'fear',
  surprise: 'surprise', surprised: 'surprise',
  disgust: 'disgust',
  neutral: 'neutral'
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Call HuggingFace Inference API with retry logic.
 * Model: cardiffnlp/twitter-roberta-base-emotion
 */
const callDistilBERT = async (text, retries = 3) => {
  const HF_TOKEN = process.env.HF_TOKEN?.trim();
  const url = 'https://router.huggingface.co/hf-inference/models/j-hartmann/emotion-english-distilroberta-base';

  logger.debug('HF token loaded:', !!HF_TOKEN);

  const headers = {
    'Content-Type': 'application/json',
    ...(HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {})
  };

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ inputs: text }),
    signal: AbortSignal.timeout(10000)
  });

  let data;
  let textBody = null;

  try {
    data = await res.json();
  } catch (err) {
    data = null;
    try {
      textBody = await res.text();
    } catch (innerErr) {
      textBody = null;
    }
  }

  const errorMessage = data && data.error ? String(data.error) : textBody || '';
  const shouldRetry = retries > 0 && (
    errorMessage.toLowerCase().includes('loading') ||
    res.status >= 500 ||
    res.status === 429
  );

  if (!res.ok) {
    const fullError = data || textBody || `status ${res.status}`;
    logger.warn('HF request failed', { status: res.status, fullError });

    if (shouldRetry) {
      await sleep(2000);
      return callDistilBERT(text, retries - 1);
    }

    throw new Error(`HF error: ${res.status} - ${JSON.stringify(fullError)}`);
  }

  logger.debug('HF response', { status: res.status, data });

  const scores = Array.isArray(data[0]) ? data[0] : data;
  return scores;
};

/**
 * Fallback: simple keyword scoring (no external call)
 */
const keywordFallback = (text) => {
  const t = text.toLowerCase();
  const hits = {
    joy:      ['happy', 'joy', 'excited', 'love', 'great', 'amazing', 'wonderful', 'fun'].filter(w => t.includes(w)).length,
    sadness:  ['sad', 'depressed', 'cry', 'miss', 'lonely', 'hurt', 'lost', 'grief'].filter(w => t.includes(w)).length,
    anger:    ['angry', 'hate', 'furious', 'annoyed', 'rage', 'mad', 'upset'].filter(w => t.includes(w)).length,
    fear:     ['scared', 'afraid', 'anxious', 'worried', 'nervous', 'terrified'].filter(w => t.includes(w)).length,
    surprise: ['surprised', 'shocked', 'wow', 'unexpected', 'suddenly'].filter(w => t.includes(w)).length,
    disgust:  ['disgusted', 'gross', 'awful', 'terrible', 'horrible'].filter(w => t.includes(w)).length,
    neutral:  1 // baseline
  };
  const top = Object.entries(hits).sort((a, b) => b[1] - a[1])[0];
  return top[0];
};

/**
 * Main export: analyze text → { mood, score, audioFeatures, keywords }
 */
const analyzeText = async (text) => {
  let mood = 'neutral';
  let score = 0.5;

  try {
    const results = await callDistilBERT(text);
    const top = results[0];
    const rawLabel = top.label || '';
    const label = LABEL_MAP[rawLabel] || rawLabel.toLowerCase();
    mood = LABEL_ALIAS[label] || label;
    score = top.score;
    logger.debug(`DistilBERT result: ${rawLabel} -> ${label} (${score.toFixed(3)})`);
  } catch (err) {
    logger.warn(`DistilBERT failed, using fallback: ${err.message}`);
    mood = keywordFallback(text);
    score = 0.6;
  }

  if (!MOOD_MAP[mood]) mood = 'neutral';

  const { valence, energy, keywords } = MOOD_MAP[mood];

  return {
    mood,
    score: parseFloat(score.toFixed(3)),
    audioFeatures: { valence, energy },
    keywords: keywords[0]
  };
};

module.exports = { analyzeText, MOOD_MAP };
