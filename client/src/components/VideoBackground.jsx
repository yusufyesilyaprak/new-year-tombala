import React from 'react';

export default function VideoBackground({
  src = '/media/login-bg.webm',
  overlayClass = 'bg-black/50',
}) {
  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#0B2922]"
      aria-hidden="true"
    >
      <video
        src={src}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-cover"
      />
      <div className={`absolute inset-0 ${overlayClass}`} />
    </div>
  );
}
