import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveOnboarding } from '../services/api';
import { useAuth } from '../store/AuthContext';

const LANGUAGES = [
  { code: 'en', label: 'English' }, { code: 'hi', label: 'Hindi' },
  { code: 'te', label: 'Telugu' }, { code: 'ta', label: 'Tamil' },
  { code: 'es', label: 'Spanish' }, { code: 'fr', label: 'French' },
  { code: 'ko', label: 'Korean' }, { code: 'ja', label: 'Japanese' },
];
const GENRES = [
  'Pop', 'Rock', 'Hip-Hop', 'Classical', 'Jazz', 'Electronic',
  'R&B', 'Folk', 'Metal', 'Indie', 'Lo-fi', 'Bollywood',
];

export default function Onboarding() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const [langs, setLangs] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const toggle = (arr, set, val) =>
    set(a => a.includes(val) ? a.filter(x => x !== val) : [...a, val]);

  const submit = async () => {
    if (!langs.length || !genres.length)
      return setErr('Pick at least one language and one genre');
    setLoading(true); setErr('');
    try {
      const d = await saveOnboarding(langs, genres.map(g => g.toLowerCase()));
      setUser(u => ({ ...u, preferences: d.preferences }));
      nav('/app');
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="page stagger" style={{ gap: '1.8rem', paddingTop: '3rem' }}>
      <div style={{ textAlign: 'center' }}>
        <h2>Hey{user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋</h2>
        <p className="muted" style={{ marginTop: 6 }}>Tell us what you love — we'll tune in</p>
      </div>

      <div style={{ width: '100%', maxWidth: 480 }}>
        <p style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 10 }}>Languages</p>
        <div className="chips">
          {LANGUAGES.map(l => (
            <span key={l.code} className={`chip${langs.includes(l.code) ? ' active' : ''}`}
              onClick={() => toggle(langs, setLangs, l.code)}>{l.label}</span>
          ))}
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: 480 }}>
        <p style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 10 }}>Genres</p>
        <div className="chips">
          {GENRES.map(g => (
            <span key={g} className={`chip${genres.includes(g) ? ' active' : ''}`}
              onClick={() => toggle(genres, setGenres, g)}>{g}</span>
          ))}
        </div>
      </div>

      {err && <p className="error-msg">{err}</p>}

      <button className="btn" style={{ maxWidth: 280 }} onClick={submit} disabled={loading}>
        {loading ? <span className="spinner" /> : 'Start Listening →'}
      </button>
    </div>
  );
}
