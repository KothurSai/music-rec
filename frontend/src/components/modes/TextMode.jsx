import { useState } from 'react';
import { analyzeText, getRecommendations } from '../../services/api';

export default function TextMode({ onResult }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const run = async () => {
    if (text.trim().length < 1) return setErr('Enter at least one word');
    setErr(''); setLoading(true);
    try {
      const mood = await analyzeText(text.trim());
      const recs = await getRecommendations(mood.mood);
      setTimeout(() => onResult({ mood: mood.mood, tracks: recs.tracks, moodData: mood }), 600);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', width: '100%', maxWidth: 480 }}>
      <p className="muted">Describe how you feel — in any words.</p>
      <textarea
        rows={4}
        placeholder="e.g. I feel restless and full of energy today…"
        value={text}
        onChange={e => setText(e.target.value)}
        style={{ resize: 'vertical' }}
        disabled={loading}
      />
      {err && <p className="error-msg">{err}</p>}
      <button className="btn" onClick={run} disabled={loading || text.trim().length < 1} style={{ maxWidth: 200 }}>
        {loading ? 'Analyzing your mood...' : 'Analyze & Recommend'}
      </button>
    </div>
  );
}
