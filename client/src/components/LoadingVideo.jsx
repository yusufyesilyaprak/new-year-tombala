import React, { useEffect, useRef, useState } from 'react';

export default function LoadingVideo({
  src = '/media/loading.webm',
  onFinish,
}) {
  const videoRef = useRef(null);
  const finishedRef = useRef(false);
  const [fadingOut, setFadingOut] = useState(false);

  const handleComplete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadingOut(true);
    setTimeout(() => {
      onFinish?.();
    }, 350);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // The user got here with a click, so try to play normally first.
    // If the browser blocks it, play muted so the intro does not get stuck.
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        video.muted = true;
        video.play().catch(() => {
          handleComplete();
        });
      });
    }
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <video
        ref={videoRef}
        src={src}
        playsInline
        preload="auto"
        onEnded={handleComplete}
        onError={handleComplete}
        className="w-full h-full object-cover"
      />

      {/* Skip button for players on a slow connection */}
      <button
        type="button"
        onClick={handleComplete}
        className="absolute bottom-5 right-6 px-3.5 py-1.5 rounded-lg bg-black/50 hover:bg-black/75 border border-white/20 text-white/75 hover:text-white text-xs font-semibold transition"
      >
        Geç →
      </button>
    </div>
  );
}
