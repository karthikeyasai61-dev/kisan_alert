import { useEffect, useRef } from 'react';

export function AuthVideoBackground() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches && videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#12261B]" aria-hidden="true">
      <video
        ref={videoRef}
        src="/videos/auth-bg.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        className="w-full h-full object-cover opacity-45"
      />
      <div className="absolute inset-0 bg-[#0D2317]/30" />
    </div>
  );
}
