import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { logout as apiLogout } from '../services/api';
import TextMode from '../components/modes/TextMode';
import EmotionCapture from '../components/modes/EmotionCapture';
import WeatherMode from '../components/modes/WeatherMode';
import CombineMode from '../components/modes/CombineMode';
import AnalyticsDashboard from '../components/ui/AnalyticsDashboard';
import TrackList from '../components/ui/TrackList';
import WeatherDisplay from '../components/ui/WeatherDisplay';
import BackgroundAnimations from '../components/ui/BackgroundAnimations';
import { motion } from 'framer-motion';

const MODES = [
  { id: 'text',    icon: '✍️',  label: 'Text',    desc: 'Describe your mood' },
  { id: 'emotion', icon: '📷',  label: 'Emotion', desc: 'Webcam facial scan' },
  { id: 'weather', icon: '🌤',  label: 'Weather', desc: 'Music for your sky' },
  { id: 'combine', icon: '✦',   label: 'Combine', desc: '40/40/20 blend' },
  { id: 'analytics', icon: '📊', label: 'Analytics', desc: 'Your music insights' },
];

// Sets CSS variable for mood-reactive background
const applyMoodBg = (mood) => {
  const map = { joy:'joy', sadness:'sadness', anger:'anger', fear:'fear', surprise:'surprise', disgust:'disgust', neutral:'neutral' };
  const key = map[mood] || 'neutral';
  document.documentElement.style.setProperty('--current-mood-bg', `var(--mood-${key})`);
};

export default function App() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('text');
  const [result, setResult] = useState(null); // { mood, tracks, moodData }
  const [emotionResult, setEmotionResult] = useState(null);
  const [emotionErr, setEmotionErr] = useState('');

  useEffect(() => {
    if (result?.mood) applyMoodBg(result.mood);
  }, [result]);

  // Reset bg on unmount
  useEffect(() => () => applyMoodBg('neutral'), []);

  const handleLogout = async () => {
    try { await apiLogout(localStorage.getItem('refreshToken')); } catch (_) {}
    logout();
    nav('/login');
  };

  const handleEmotionResult = async (moodData) => {
    setEmotionResult(moodData);
    // Fetch recommendations for the detected emotion mood
    try {
      const { getRecommendations } = await import('../services/api');
      const recs = await getRecommendations(moodData.mood);
      setResult({ mood: moodData.mood, tracks: recs.tracks, moodData });
    } catch (_) {}
  };

  return (
    <div style={{ position: 'relative', zIndex: 1 }}>
      <BackgroundAnimations mood={result?.mood || 'neutral'} />
      {/* Nav */}
      <nav className="nav">
        <span className="nav-logo">Moodwave</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span className="muted" style={{ fontSize: '0.85rem' }}>{user?.name}</span>
          <button className="nav-btn" onClick={handleLogout}>Sign out</button>
        </div>
      </nav>

      <div className="page" style={{ paddingTop: '1rem', gap: '2rem' }}>
        {/* Mode selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h2 style={{ textAlign: 'center', marginBottom: '0.4rem' }}>
            <span className="italic">Let's find your vibe 🎵</span>
          </h2>
          <p className="muted" style={{ textAlign: 'center', marginBottom: '1.2rem' }}>Pick a mode to get personalised music</p>
          <div style={{ display: 'flex', gap: '12px', width: '100%', overflowX: 'auto', paddingBottom: '8px' }}>
            {MODES.map(m => (
              <motion.div
                key={m.id}
                className={`mode-card${mode === m.id ? ' active' : ''}`}
                onClick={() => { setMode(m.id); setResult(null); }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: MODES.indexOf(m) * 0.1 }}
              >
                <div className="icon">{m.icon}</div>
                <h3>{m.label}</h3>
                <p>{m.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Active mode panel */}
        <motion.div
          className="card fade-up"
          style={{ width: '100%', maxWidth: 540 }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          {mode === 'text'    && <TextMode onResult={setResult} />}
          {mode === 'emotion' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
              <p className="muted">Scan your face for 5 seconds to detect emotion.</p>
              <EmotionCapture onResult={handleEmotionResult} onError={setEmotionErr} />
              {emotionErr && <p className="error-msg">{emotionErr}</p>}
              {emotionResult && (
                <p style={{ fontSize: '0.85rem' }}>
                  Detected: <span className="mood-badge">{emotionResult.mood}</span>
                  &nbsp;({(emotionResult.score * 100).toFixed(0)}% confidence)
                </p>
              )}
            </div>
          )}
          {mode === 'weather' && <WeatherMode onResult={setResult} />}
          {mode === 'combine' && <CombineMode onResult={setResult} />}
          {mode === 'analytics' && <AnalyticsDashboard />}
        </motion.div>

        {/* Results */}
        {result && (
          <motion.div
            className="fade-up"
            style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            {mode === 'weather' && result.moodData && <WeatherDisplay moodData={result.moodData} />}
            <TrackList tracks={result.tracks} mood={result.mood} />
          </motion.div>
        )}
      </div>
    </div>
  );
}
