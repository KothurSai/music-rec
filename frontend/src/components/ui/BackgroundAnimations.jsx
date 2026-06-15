import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const moodAnimations = {
  joy: {
    particles: 8,
    color: 'rgba(255,200,60,0.1)',
    animation: { y: [0, -20, 0], rotate: [0, 360], scale: [1, 1.2, 1] },
    transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
  },
  sadness: {
    particles: 6,
    color: 'rgba(60,100,200,0.1)',
    animation: { y: [0, 10, 0], opacity: [0.5, 1, 0.5] },
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' }
  },
  anger: {
    particles: 5,
    color: 'rgba(220,60,60,0.1)',
    animation: { x: [0, 10, -10, 0], scale: [1, 1.1, 1] },
    transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' }
  },
  fear: {
    particles: 7,
    color: 'rgba(120,60,200,0.1)',
    animation: { scale: [1, 0.8, 1.2, 1], opacity: [0.7, 1, 0.7] },
    transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
  },
  surprise: {
    particles: 9,
    color: 'rgba(60,200,180,0.1)',
    animation: { y: [0, -30, 0], rotate: [0, 180, 360] },
    transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' }
  },
  disgust: {
    particles: 4,
    color: 'rgba(100,160,60,0.1)',
    animation: { x: [0, 5, -5, 0], y: [0, 5, -5, 0] },
    transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' }
  },
  neutral: {
    particles: 3,
    color: 'rgba(100,100,120,0.05)',
    animation: { opacity: [0.3, 0.7, 0.3] },
    transition: { duration: 5, repeat: Infinity, ease: 'easeInOut' }
  }
};

export default function BackgroundAnimations({ mood }) {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    const config = moodAnimations[mood] || moodAnimations.neutral;
    const newParticles = Array.from({ length: config.particles }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 50 + 20,
      delay: Math.random() * 2
    }));
    setParticles(newParticles);
  }, [mood]);

  const config = moodAnimations[mood] || moodAnimations.neutral;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 0,
      overflow: 'hidden'
    }}>
      {particles.map(particle => (
        <motion.div
          key={particle.id}
          style={{
            position: 'absolute',
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            borderRadius: '50%',
            background: config.color,
            filter: 'blur(10px)'
          }}
          animate={config.animation}
          transition={{ ...config.transition, delay: particle.delay }}
        />
      ))}
    </div>
  );
}