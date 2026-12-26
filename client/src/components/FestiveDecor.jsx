import React from 'react';

function Snowman({ x, y, scale = 1, scarf = '#D9383A', hat = '#1E293B', flip = false }) {
  const transform = `translate(${x}, ${y}) scale(${flip ? -scale : scale}, ${scale})`;
  return (
    <g transform={transform}>
      {/* Body shadow */}
      <ellipse cx="0" cy="48" rx="28" ry="6" fill="#0B2922" opacity="0.22" />

      {/* Twig arms */}
      <path
        d="M -18 8 L -38 -6 M -32 -1 L -38 -13 M -30 0 L -41 2"
        stroke="#6B4423"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 18 8 L 38 -5 M 31 0 L 38 -12 M 30 1 L 41 3"
        stroke="#6B4423"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* Bottom and middle snowballs */}
      <circle cx="0" cy="28" r="22" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      <circle cx="0" cy="4" r="16" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />

      {/* Coal buttons */}
      <circle cx="0" cy="20" r="2.3" fill="#1E293B" />
      <circle cx="0" cy="29" r="2.3" fill="#1E293B" />
      <circle cx="0" cy="38" r="2.3" fill="#1E293B" />

      {/* Scarf */}
      <rect x="-14" y="-8" width="28" height="7" rx="3.5" fill={scarf} />
      <path d="M 6 -3 L 13 13 L 5 14 L 1 -2 Z" fill={scarf} />
      <line x1="-8" y1="-4.5" x2="8" y2="-4.5" stroke="#F5C563" strokeWidth="1.2" strokeDasharray="3 3" />

      {/* Head */}
      <circle cx="0" cy="-19" r="12.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      {/* Eyes and pink cheeks */}
      <circle cx="-4.2" cy="-22" r="1.7" fill="#0F172A" />
      <circle cx="4.2" cy="-22" r="1.7" fill="#0F172A" />
      <circle cx="-7.5" cy="-18" r="2.2" fill="#FDA4AF" opacity="0.65" />
      <circle cx="7.5" cy="-18" r="2.2" fill="#FDA4AF" opacity="0.65" />
      {/* Carrot nose */}
      <polygon points="0,-19 11,-17 0,-15.5" fill="#F97316" />
      {/* Smile */}
      <path d="M -4 -13.5 Q 0 -10.5 4 -13.5" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" fill="none" />

      {/* Top hat */}
      <rect x="-14" y="-32" width="28" height="4" rx="2" fill={hat} />
      <rect x="-9.5" y="-47" width="19" height="16" rx="2.5" fill={hat} />
      <rect x="-9.5" y="-35.5" width="19" height="3.5" fill={scarf} />
    </g>
  );
}

function MiniPine({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="-4" y="18" width="8" height="14" rx="1.5" fill="#5C3A21" />
      <polygon points="0,-34 -22,2 22,2" fill="#14532D" />
      <polygon points="0,-20 -26,14 26,14" fill="#166534" />
      <polygon points="0,-6 -30,24 30,24" fill="#15803D" />
      {/* Snowy tips */}
      <polygon points="0,-34 -9,-19 0,-22 9,-19" fill="#F1F5F9" opacity="0.9" />
      {/* Small ornaments */}
      <circle cx="-7" cy="-4" r="2.4" fill="#F5C563" />
      <circle cx="9" cy="6" r="2.4" fill="#EF4444" />
      <circle cx="-11" cy="14" r="2.4" fill="#EF4444" />
      <circle cx="6" cy="17" r="2.4" fill="#F5C563" />
      {/* Star on top */}
      <circle cx="0" cy="-36" r="3.5" fill="#F5C563" />
    </g>
  );
}

function GiftBox({ x, y, w = 24, h = 20, boxColor = '#D9383A', ribbon = '#F5C563' }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="0" y="0" width={w} height={h} rx="3" fill={boxColor} />
      <rect x={w / 2 - 2.5} y="0" width="5" height={h} fill={ribbon} />
      <rect x="0" y={h / 2 - 2.5} width={w} height="5" fill={ribbon} />
      <ellipse cx={w / 2 - 4} cy="-2" rx="4" ry="2.2" fill={ribbon} />
      <ellipse cx={w / 2 + 4} cy="-2" rx="4" ry="2.2" fill={ribbon} />
    </g>
  );
}

const LIGHT_BULBS = [
  { x: 55, y: 17, c: '#F5C563', d: '0s' },
  { x: 145, y: 31, c: '#EF4444', d: '0.6s' },
  { x: 240, y: 20, c: '#34D399', d: '1.2s' },
  { x: 335, y: 15, c: '#F5C563', d: '0.3s' },
  { x: 430, y: 31, c: '#38BDF8', d: '0.9s' },
  { x: 525, y: 20, c: '#EF4444', d: '1.5s' },
  { x: 625, y: 15, c: '#F5C563', d: '0.4s' },
  { x: 720, y: 32, c: '#34D399', d: '1.1s' },
  { x: 815, y: 20, c: '#EF4444', d: '0.2s' },
  { x: 910, y: 15, c: '#F5C563', d: '0.8s' },
  { x: 1005, y: 31, c: '#38BDF8', d: '1.4s' },
  { x: 1100, y: 20, c: '#EF4444', d: '0.5s' },
  { x: 1195, y: 15, c: '#34D399', d: '1.0s' },
  { x: 1290, y: 31, c: '#F5C563', d: '0.7s' },
  { x: 1385, y: 18, c: '#EF4444', d: '1.3s' },
];

const HANGING_BAUBLES = [
  { x: 95, len: 34, r: 9.5, c: '#D9383A', accent: '#F5C563' },
  { x: 290, len: 26, r: 8, c: '#F5C563', accent: '#FFF7D6' },
  { x: 480, len: 34, r: 9.5, c: '#D9383A', accent: '#F5C563' },
  { x: 675, len: 26, r: 8, c: '#F5C563', accent: '#FFF7D6' },
  { x: 765, len: 26, r: 8, c: '#F5C563', accent: '#FFF7D6' },
  { x: 955, len: 34, r: 9.5, c: '#D9383A', accent: '#F5C563' },
  { x: 1150, len: 26, r: 8, c: '#F5C563', accent: '#FFF7D6' },
  { x: 1340, len: 34, r: 9.5, c: '#D9383A', accent: '#F5C563' },
];

export default function FestiveDecor() {
  return (
    <>
      {/* Top decoration: garland, lights and hanging baubles */}
      <div
        className="absolute top-0 left-0 right-0 h-[76px] pointer-events-none z-20 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="xMidYMin slice"
          className="w-full h-full"
        >
          {/* Pine branch curves */}
          <path
            d="M 0 0 Q 145 44 290 8 Q 435 44 580 8 Q 720 46 860 8 Q 1005 44 1150 8 Q 1295 44 1440 0 L 1440 0 L 0 0 Z"
            fill="#0F3D2E"
            opacity="0.92"
          />
          <path
            d="M 0 4 Q 145 40 290 6 Q 435 40 580 6 Q 720 42 860 6 Q 1005 40 1150 6 Q 1295 40 1440 4"
            fill="none"
            stroke="#1A5C44"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M 0 6 Q 145 36 290 8 Q 435 36 580 8 Q 720 38 860 8 Q 1005 36 1150 8 Q 1295 36 1440 6"
            fill="none"
            stroke="#247556"
            strokeWidth="4"
            strokeDasharray="10 8"
          />

          {/* Gold light cable */}
          <path
            d="M 0 8 Q 145 38 290 10 Q 435 38 580 10 Q 720 40 860 10 Q 1005 38 1150 10 Q 1295 38 1440 8"
            fill="none"
            stroke="#F5C563"
            strokeWidth="1.5"
            opacity="0.7"
          />

          {/* Hanging baubles */}
          {HANGING_BAUBLES.map((b, i) => (
            <g key={i}>
              <line x1={b.x} y1={12} x2={b.x} y2={b.len} stroke="#F5C563" strokeWidth="1.4" opacity="0.8" />
              <rect x={b.x - 3} y={b.len - 2} width="6" height="4" rx="1" fill="#F5C563" />
              <circle cx={b.x} cy={b.len + b.r} r={b.r} fill={b.c} />
              <circle
                cx={b.x - b.r * 0.32}
                cy={b.len + b.r * 0.65}
                r={b.r * 0.28}
                fill={b.accent}
                opacity="0.75"
              />
            </g>
          ))}

          {/* Softly glowing lights */}
          {LIGHT_BULBS.map((l, i) => (
            <g key={i} className="festive-bulb" style={{ animationDelay: l.d }}>
              <circle cx={l.x} cy={l.y} r="8" fill={l.c} opacity="0.22" />
              <circle cx={l.x} cy={l.y} r="3.8" fill={l.c} />
              <circle cx={l.x - 1} cy={l.y - 1} r="1.2" fill="#FFFFFF" opacity="0.9" />
            </g>
          ))}
        </svg>
      </div>

      {/* Bottom decoration: snow hills, snowmen, pine trees and gifts */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[112px] pointer-events-none z-20 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 115"
          preserveAspectRatio="xMidYMax slice"
          className="w-full h-full"
        >
          {/* Back snow hills */}
          <path
            d="M 0 88 Q 220 52 460 80 Q 720 105 980 74 Q 1220 48 1440 84 L 1440 115 L 0 115 Z"
            fill="#CBD5E1"
            opacity="0.25"
          />

          {/* Pine trees */}
          <MiniPine x={55} y={76} scale={0.85} />
          <MiniPine x={365} y={84} scale={0.68} />
          <MiniPine x={685} y={82} scale={0.72} />
          <MiniPine x={1060} y={84} scale={0.68} />
          <MiniPine x={1385} y={76} scale={0.88} />

          {/* Front snow cover */}
          <path
            d="M 0 96 Q 190 76 380 94 Q 580 110 780 90 Q 980 72 1190 95 Q 1330 106 1440 88 L 1440 115 L 0 115 Z"
            fill="#E2E8F0"
            opacity="0.92"
          />
          <path
            d="M 0 104 Q 260 88 540 103 Q 840 114 1140 97 Q 1300 90 1440 102 L 1440 115 L 0 115 Z"
            fill="#F8FAFC"
          />

          {/* Snowmen */}
          <Snowman x={130} y={62} scale={0.82} scarf="#D9383A" hat="#1E293B" />
          <Snowman x={485} y={69} scale={0.68} scarf="#15803D" hat="#7F1D1D" flip />
          <Snowman x={945} y={67} scale={0.72} scarf="#2563EB" hat="#1E293B" />
          <Snowman x={1295} y={61} scale={0.84} scarf="#D9383A" hat="#0F172A" flip />

          {/* Small gift boxes */}
          <GiftBox x={175} y={88} w={22} h={18} boxColor="#D9383A" ribbon="#F5C563" />
          <GiftBox x={202} y={93} w={17} h={14} boxColor="#15803D" ribbon="#F8FAFC" />
          <GiftBox x={720} y={90} w={20} h={16} boxColor="#B45309" ribbon="#FDE68A" />
          <GiftBox x={1225} y={89} w={22} h={18} boxColor="#D9383A" ribbon="#F5C563" />
        </svg>
      </div>
    </>
  );
}
