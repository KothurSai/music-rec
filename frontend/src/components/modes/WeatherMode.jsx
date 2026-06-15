import { useState } from 'react';
import { analyzeWeather, getRecommendations } from '../../services/api';

export default function WeatherMode({ onResult }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const run = async () => {
    setErr(''); setLoading(true);
    try {
      const pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 })
      );
      const { latitude: lat, longitude: lon } = pos.coords;
      const mood = await analyzeWeather(lat, lon);
      const recs = await getRecommendations(mood.mood);
      setTimeout(() => onResult({ mood: mood.mood, tracks: recs.tracks, moodData: mood }), 600);
    } catch (e) {
      setErr(e.code === 1 ? 'Location access denied' : e.message);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', alignItems: 'center', width: '100%', maxWidth: 480 }}>
      <p className="muted" style={{ textAlign: 'center' }}>
        We'll read the weather at your location and pick music to match the sky.
      </p>
      {err && <p className="error-msg">{err}</p>}
      <button className="btn" onClick={run} disabled={loading} style={{ maxWidth: 260 }}>
        {loading ? 'Finding songs for your sky...' : '🌤 Use My Weather'}
      </button>
    </div>
  );
}
