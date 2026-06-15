// EmotionCapture.jsx
// Runs TF.js + face-api.js (FER) entirely in browser.
// Captures ~5s of webcam frames, aggregates predictions, POSTs to /api/emotion/analyze

import { useEffect, useRef, useState, useCallback } from 'react';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
const CAPTURE_MS = 5000;
const FPS_LIMIT = 4; // frames per second — keeps it light
const FRAME_INTERVAL = 1000 / FPS_LIMIT;

let faceApiLoaded = false; // module-level cache — load once

const loadFaceApi = async () => {
  if (faceApiLoaded) return window.faceapi;
  // Dynamically import face-api (loaded via CDN script tag in index.html)
  const faceapi = window.faceapi;
  if (!faceapi) throw new Error('face-api.js not loaded. Add CDN script to index.html');
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
  ]);
  faceApiLoaded = true;
  return faceapi;
};

// Required in index.html:
// <script src="https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js"></script>

export default function EmotionCapture({ onResult, onError }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const frameTimerRef = useRef(null);

  const [phase, setPhase] = useState('idle'); // idle | loading | capturing | processing | done | error
  const [countdown, setCountdown] = useState(5);
  const framesRef = useRef([]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    clearTimeout(timerRef.current);
    clearInterval(frameTimerRef.current);
  }, []);

  const captureFrames = useCallback(async (faceapi) => {
    framesRef.current = [];
    const video = videoRef.current;
    let elapsed = 0;

    return new Promise((resolve) => {
      frameTimerRef.current = setInterval(async () => {
        elapsed += FRAME_INTERVAL;
        setCountdown(Math.max(0, Math.ceil((CAPTURE_MS - elapsed) / 1000)));

        try {
          const detection = await faceapi
            .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceExpressions();

          if (detection?.expressions) {
            const expressions = detection.expressions;
            const top = Object.entries(expressions).sort((a, b) => b[1] - a[1])[0];
            framesRef.current.push({ emotion: top[0], score: parseFloat(top[1].toFixed(3)) });
          }
        } catch (_) { /* skip frame on error */ }

        if (elapsed >= CAPTURE_MS) {
          clearInterval(frameTimerRef.current);
          resolve(framesRef.current);
        }
      }, FRAME_INTERVAL);
    });
  }, []);

  const start = useCallback(async () => {
    setPhase('loading');
    setCountdown(5);
    framesRef.current = [];

    try {
      const faceapi = await loadFaceApi();

      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      setPhase('capturing');
      const frames = await captureFrames(faceapi);
      setPhase('processing');
      stopCamera();

      if (frames.length === 0) throw new Error('No face detected. Try better lighting.');

      // POST aggregated frames to backend
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/emotion/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ frames })
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const result = await res.json();

      setPhase('done');
      onResult?.(result);
    } catch (err) {
      stopCamera();
      setPhase('error');
      onError?.(err.message);
    }
  }, [captureFrames, stopCamera, onResult, onError]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const labels = {
    idle:       { text: 'Start Emotion Scan', action: start },
    loading:    { text: 'Loading model…', action: null },
    capturing:  { text: `Scanning… ${countdown}s`, action: null },
    processing: { text: 'Analyzing…', action: null },
    done:       { text: 'Scan Again', action: start },
    error:      { text: 'Retry', action: start }
  };

  const { text, action } = labels[phase];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        width={320}
        height={240}
        style={{
          borderRadius: 8,
          display: phase === 'capturing' ? 'block' : 'none',
          transform: 'scaleX(-1)' // mirror
        }}
      />
      <button
        onClick={action || undefined}
        disabled={!action}
        style={{ padding: '10px 24px', borderRadius: 6, cursor: action ? 'pointer' : 'not-allowed' }}
      >
        {text}
      </button>
      {phase === 'capturing' && (
        <small>{framesRef.current.length} frame{framesRef.current.length !== 1 ? 's' : ''} captured</small>
      )}
    </div>
  );
}
