import { motion, AnimatePresence } from 'framer-motion';

export default function MiniPlayer({ track, onClose }) {
  if (!track) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="mini-player"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      >
        <div className="mini-player-content">
          {track.imageUrl ? (
            <img src={track.imageUrl} alt={track.album} className="mini-player-img" />
          ) : (
            <div className="mini-player-img placeholder">🎵</div>
          )}
          <div className="mini-player-info">
            <div className="mini-player-label">Now Playing</div>
            <div className="mini-player-name">{track.name}</div>
            <div className="mini-player-artist">{track.artist}</div>
          </div>
          <button className="mini-player-close" onClick={onClose} title="Close">✕</button>
        </div>
        {track.trackId && (
          <iframe
            src={`https://open.spotify.com/embed/track/${track.trackId}?utm_source=generator&theme=0`}
            width="100%"
            height="80"
            frameBorder="0"
            allowFullScreen=""
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            style={{ borderRadius: '0 0 12px 12px' }}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}