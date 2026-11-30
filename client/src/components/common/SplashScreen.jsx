import { useState, useEffect, useRef } from 'react';
import './SplashScreen.css';

const SPLASH_SESSION_KEY = 'safar_splash_shown';

export default function SplashScreen({ onComplete }) {
  const [fading, setFading] = useState(false);
  const videoRef = useRef(null);
  const doneRef = useRef(false);

  const finishSplash = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in private browsing
    }
    setFading(true);
    setTimeout(() => {
      onComplete?.();
    }, 450);
  };

  useEffect(() => {
    // Safety fallback in case autoplay is blocked or video stalls
    const fallbackTimer = setTimeout(finishSplash, 9000);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay blocked by browser policy; dismiss gracefully
        finishSplash();
      });
    }
    return () => clearTimeout(fallbackTimer);
  }, []);

  return (
    <div
      className={`safar-splash-overlay ${fading ? 'safar-splash-fading' : ''}`}
      role="dialog"
      aria-label="Safar intro animation"
    >
      <video
        ref={videoRef}
        className="safar-splash-video"
        src="/safar-intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishSplash}
        onError={finishSplash}
      />
      <button
        type="button"
        className="safar-splash-skip"
        onClick={finishSplash}
        aria-label="Skip intro animation"
      >
        Skip
      </button>
    </div>
  );
}
