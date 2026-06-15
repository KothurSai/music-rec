import { useState } from 'react';
import { sendFeedback } from '../../services/api';
import { motion } from 'framer-motion';
import MiniPlayer from './MiniPlayer';

function TrackCard({ track, delay, isSelected, onSelect }) {
  const [fb, setFb] = useState(null); // 'like' | 'dislike' | null

  const doFeedback = async (action) => {
    const next = fb === action ? null : action;
    setFb(next);
    if (next) {
      try { await sendFeedback(track.trackId, track.name, track.artist, next); }
      catch (_) {}
    }
  };

  return (
    <motion.div
      className={`track-card${isSelected ? ' selected' : ''}`}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ scale: 1.02, boxShadow: '0 8px 25px rgba(0,0,0,0.3)' }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(track)}
      style={{ cursor: 'pointer' }}
    >
      {track.imageUrl
        ? <img className="track-thumb" src={track.imageUrl} alt={track.album} />
        : <div className="track-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>🎵</div>
      }
      <div className="track-info">
        <div className="track-name">{track.name}</div>
        <div className="track-artist">{track.artist}</div>
        {track.externalUrl && (
          <a href={track.externalUrl} target="_blank" rel="noreferrer"
            style={{ color: 'var(--accent)', fontSize: '0.75rem', marginTop: 2, display: 'inline-block' }}>
            Open in Spotify ↗
          </a>
        )}
      </div>
      <div className="track-actions" onClick={(e) => e.stopPropagation()}>
        <button className={`like-btn${fb === 'like' ? ' liked' : ''}`} onClick={() => doFeedback('like')} title="Like">♥</button>
        <button className={`like-btn${fb === 'dislike' ? ' disliked' : ''}`} onClick={() => doFeedback('dislike')} title="Dislike">✕</button>
      </div>
    </motion.div>
  );
}

export default function TrackList({ tracks, mood }) {
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [showPlayer, setShowPlayer] = useState(false);

  const handleSelectTrack = (track) => {
    setSelectedTrack(track);
    setShowPlayer(true);
  };

  const handleClosePlayer = () => {
    setShowPlayer(false);
  };

  return (
    <div style={{ width: '100%', maxWidth: 600 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1rem' }}>
        <span className="mood-badge">{mood}</span>
        {tracks?.length ? <span className="muted">{tracks.length} tracks</span> : <span className="muted">No tracks found</span>}
      </div>
      {tracks?.length ? (
        <div className="track-list">
          {tracks.map((t, i) => (
            <TrackCard 
              key={t.trackId} 
              track={t} 
              delay={i * 0.1} 
              isSelected={selectedTrack?.trackId === t.trackId}
              onSelect={handleSelectTrack}
            />
          ))}
        </div>
      ) : (
        <p className="muted" style={{ textAlign: 'center' }}>
          Try a different mood or check your Spotify credentials.
        </p>
      )}

      {/* Mini Player */}
      {showPlayer && selectedTrack && (
        <MiniPlayer track={selectedTrack} onClose={handleClosePlayer} />
      )}
    </div>
  );
}
