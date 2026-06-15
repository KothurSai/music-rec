const { MOOD_MAP } = require('./textService');
const logger = require('../utils/logger');

// OWM condition code ranges → mood
// https://openweathermap.org/weather-conditions
const codeToMood = (code) => {
  if (code >= 200 && code < 300) return 'anger';     // thunderstorm
  if (code >= 300 && code < 400) return 'sadness';   // drizzle
  if (code >= 500 && code < 600) return 'sadness';   // rain
  if (code >= 600 && code < 700) return 'neutral';   // snow
  if (code >= 700 && code < 800) return 'fear';      // fog/haze/dust
  if (code === 800)               return 'joy';       // clear sky
  if (code >= 801 && code <= 802) return 'joy';       // few/scattered clouds
  if (code >= 803 && code <= 804) return 'neutral';  // broken/overcast
  return 'neutral';
};

// Score based on temp comfort (15-25°C sweet spot)
const tempScore = (celsius) => {
  if (celsius >= 15 && celsius <= 25) return 0.85;
  if (celsius > 25 && celsius <= 35) return 0.65;
  if (celsius < 15 && celsius >= 5)  return 0.55;
  return 0.4; // extreme cold or heat
};

const fetchWeatherMood = async (lat, lon) => {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error('OPENWEATHER_API_KEY not set');

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`OpenWeatherMap error: ${res.status}`);

  const data = await res.json();
  const code  = data.weather?.[0]?.id ?? 800;
  const desc  = data.weather?.[0]?.description ?? 'clear sky';
  const temp  = data.main?.temp ?? 20;
  const city  = data.name ?? 'Unknown';

  const mood  = codeToMood(code);
  const score = tempScore(temp);

  const { valence, energy, keywords } = MOOD_MAP[mood];

  logger.debug(`Weather [${city}]: ${desc} (${temp}°C) → ${mood}`);

  return {
    mood,
    score: parseFloat(score.toFixed(3)),
    audioFeatures: { valence, energy },
    keywords,
    weather: { city, description: desc, temp: Math.round(temp), code }
  };
};

module.exports = { fetchWeatherMood };
