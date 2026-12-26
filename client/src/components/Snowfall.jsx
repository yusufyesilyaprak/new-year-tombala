import React, { useMemo } from 'react';

export default function Snowfall() {
  const flakes = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => ({
      id: i,
      left: `${(i * 10.3 + 4) % 100}%`,
      size: 3 + (i % 3) * 1.5,
      duration: 14 + (i % 5) * 3,
      delay: -(i * 2.1),
      opacity: 0.16 + (i % 3) * 0.06,
      drift: (i % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 8),
    }));
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--snow-opacity': f.opacity,
            '--snow-drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
