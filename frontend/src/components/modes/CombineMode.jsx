import { useState } from 'react';
import { analyzeText, analyzeWeather, analyzeCombine } from '../../services/api';

export default function CombineMode({ onResult }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const run = async () => {
    setErr(''); setLoading(true);
    const sources = {};

    try {
      // Text (optional — only if user typed something)
      if (text.trim().length >= 3) {
        setStatus('Analysing text…');
        try { sources.text = await analyzeText(text.trim()); } catch (_) {}
      }

      // Weather (optional — skip if geo denied)
      setStatus('Reading weather…');
      try {
        const pos = await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 6000 })
        );
        sources.weather = await analyzeWeather(pos.coords.latitude, pos.coords.longitude);
      } catch (_) {}

      if (!sources.text && !sources.weather)
        throw new Error('Need at least text or location to combine');

      setStatus('Combining signals…');
      const result = await analyzeCombine({ ...sources, count: 10 });
      onResult({ mood: result.mood, tracks: result.tracks, moodData: result });
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); setStatus(''); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', width: '100%', maxWidth: 480 }}>
      <p className="muted">Combine how you <em>feel</em> + what's <em>outside</em> for the perfect mix.</p>
      <textarea
        rows={3}
        placeholder="Optional: describe your mood…"
        value={text}
        onChange={e => setText(e.target.value)}
        style={{ resize: 'vertical' }}
      />
      <p className="muted" style={{ fontSize: '0.78rem' }}>
        🌍 Weather will be auto-detected &nbsp;·&nbsp; 📷 Add emotion via the Emotion mode separately
      </p>
      {status && <p className="muted" style={{ animation: 'pulse 1s infinite' }}>{status}</p>}
      {err && <p className="error-msg">{err}</p>}
      <button className="btn" onClick={run} disabled={loading}>
        {loading ? <span className="spinner" /> : '✦ Combine Signals →'}
      </button>
    </div>
  );
}
