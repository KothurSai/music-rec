import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAnalytics } from '../../services/api';

const MOOD_COLORS = {
  joy: '#4ade80',
  sadness: '#60a5fa',
  anger: '#f87171',
  fear: '#a78bfa',
  surprise: '#fbbf24',
  disgust: '#34d399',
  neutral: '#94a3b8'
};

const MOOD_ICONS = {
  joy: '😊',
  sadness: '😢',
  anger: '😠',
  fear: '😨',
  surprise: '😲',
  disgust: '🤢',
  neutral: '😐'
};

// Simple bar chart component
function BarChart({ data, maxValue }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {data.map((item, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '1.2rem', width: '24px', textAlign: 'center' }}>{item.icon}</span>
          <span style={{ width: '70px', fontSize: '0.85rem', fontWeight: 500 }}>{item.label}</span>
          <div style={{ flex: 1, height: '20px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / maxValue) * 100}%` }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              style={{
                height: '100%',
                background: item.color,
                borderRadius: '4px'
              }}
            />
          </div>
          <span className="muted" style={{ width: '40px', textAlign: 'right', fontSize: '0.85rem' }}>{item.value}</span>
        </div>
      ))}
    </div>
  );
}

// Pie chart component using CSS
function PieChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let cumulative = 0;
  
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: '120px', height: '120px', borderRadius: '50%', background: '#e2e8f0' }}>
        {data.map((item, idx) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;
          const startAngle = cumulative * 3.6;
          const endAngle = (cumulative + percentage) * 3.6;
          cumulative += percentage;
          
          // Create conic gradient for pie slice
          const gradient = `conic-gradient(${item.color} ${startAngle}deg ${endAngle}deg, transparent ${endAngle}deg ${startAngle + 360}deg)`;
          
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                background: gradient,
                opacity: 0.9
              }}
            />
          );
        })}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '60px', height: '60px', background: 'var(--bg-primary)', borderRadius: '50%' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {data.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: item.color }} />
            <span>{item.label}</span>
            <span className="muted">({item.value})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Line chart for activity over time
function LineChart({ data }) {
  if (!data.length) return null;
  
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const height = 100;
  const width = data.length > 1 ? (data.length - 1) * 40 : 100;
  
  // Create path for line
  const points = data.map((d, i) => ({
    x: i * 40,
    y: height - (d.value / maxVal) * height
  }));
  
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L 0 ${height} Z`;
  
  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg width={Math.max(width, 200)} height={height + 30} style={{ display: 'block' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick, i) => (
          <line
            key={i}
            x1="0"
            y1={height - tick * height}
            x2={width}
            y2={height - tick * height}
            stroke="#e2e8f0"
            strokeDasharray="4"
          />
        ))}
        {/* Area fill */}
        <path d={areaD} fill="url(#gradient)" opacity="0.3" />
        {/* Line */}
        <path d={pathD} fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Dots */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4" fill="#8b5cf6" stroke="white" strokeWidth="2" />
        ))}
        {/* X-axis labels */}
        {data.map((d, i) => (
          <text key={i} x={i * 40} y={height + 20} textAnchor="middle" fontSize="10" fill="#64748b">
            {d.label}
          </text>
        ))}
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const result = await getAnalytics();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p className="muted">Loading analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p className="error-msg">Failed to load analytics: {error}</p>
      </div>
    );
  }

  const { summary, moodDistribution, recentHistory, topTracks, modeUsage } = data || {};

  return (
    <div style={{ width: '100%', maxWidth: 800, margin: '0 auto' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          📊 Your Music Analytics
        </h2>

        {/* Summary Cards */}
        {summary && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div className="card" style={{ textAlign: 'center', padding: '1.2rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.totalSessions}</div>
              <div className="muted">Total Sessions</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '1.2rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.likedTracks}</div>
              <div className="muted">Liked Songs</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '1.2rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.dislikedTracks}</div>
              <div className="muted">Disliked Songs</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '1.2rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{summary.topMood || '—'}</div>
              <div className="muted">Top Mood</div>
            </div>
          </div>
        )}

        {/* Mood Distribution */}
        {moodDistribution && moodDistribution.length > 0 && (
          <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>🎭 Mood Distribution</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {moodDistribution.map((item) => (
                <div key={item.mood} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>{MOOD_ICONS[item.mood] || '🎵'}</span>
                  <span style={{ width: '80px', fontWeight: 500 }}>{item.mood}</span>
                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${item.percentage}%`,
                        height: '100%',
                        background: MOOD_COLORS[item.mood] || '#94a3b8',
                        borderRadius: '4px',
                        transition: 'width 0.5s ease'
                      }}
                    />
                  </div>
                  <span className="muted" style={{ width: '50px', textAlign: 'right' }}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mode Usage */}
        {modeUsage && modeUsage.length > 0 && (
          <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>📱 Mode Usage</h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {modeUsage.map((item) => (
                <div
                  key={item.mode}
                  style={{
                    padding: '0.75rem 1.25rem',
                    background: 'var(--bg-secondary)',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
                    {item.mode === 'text' ? '✍️' : item.mode === 'emotion' ? '📷' : item.mode === 'weather' ? '🌤' : '✦'}
                  </div>
                  <div style={{ fontWeight: 'bold' }}>{item.count}</div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>{item.mode}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent History */}
        {recentHistory && recentHistory.length > 0 && (
          <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>🕐 Recent Sessions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {recentHistory.slice(0, 10).map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '0.5rem',
                    borderRadius: '6px',
                    background: 'var(--bg-secondary)'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>{MOOD_ICONS[item.mood] || '🎵'}</span>
                  <span style={{ fontWeight: 500, flex: 1 }}>{item.mood}</span>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>{item.mode}</span>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    {new Date(item.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Liked Tracks */}
        {topTracks && topTracks.length > 0 && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>❤️ Top Liked Tracks</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {topTracks.slice(0, 5).map((track, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: 'var(--bg-secondary)'
                  }}
                >
                  <span style={{ fontSize: '1.2rem', width: '24px', textAlign: 'center', color: 'var(--accent)' }}>
                    {idx + 1}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{track.trackName}</div>
                    <div className="muted" style={{ fontSize: '0.85rem' }}>{track.artist}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {(!data || (summary?.totalSessions || 0) === 0) && (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>📈</p>
            <h3>No analytics yet</h3>
            <p className="muted">Start using the app to see your music insights here!</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}