/* =========================================================================
   Mascot.jsx — "Pico", the app's companion. Pure SVG + CSS, no assets:
   it renders at any size, works offline and never blocks the UI.
   mood: idle | happy | sad | think
   ========================================================================= */

import React from 'react';

const BODY = '#12a150';
const BELLY = '#eaf7ef';
const BEAK = '#f2a33c';
const DARK = '#12312a';

export default function Mascot({ mood = 'idle', size = 96, className = '', style }) {
  const eyeY = mood === 'happy' ? 44 : 46;
  const mouthOpen = mood === 'happy';
  const tilt = mood === 'sad' ? 'rotate(6 60 70)' : mood === 'think' ? 'rotate(-6 60 70)' : undefined;

  return (
    <svg
      className={`rc-mascot rc-mascot--${mood} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="بيكو"
      style={style}
    >
      <defs>
        <linearGradient id="pico-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16b45a" />
          <stop offset="100%" stopColor={BODY} />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="108" rx="26" ry="5" fill="rgba(0,0,0,0.12)" />

      <g transform={tilt}>
        {/* wings */}
        <ellipse cx="24" cy="72" rx="9" ry="17" fill="#0f9c47" transform="rotate(18 24 72)" />
        <ellipse cx="96" cy="72" rx="9" ry="17" fill="#0f9c47" transform="rotate(-18 96 72)" />

        {/* body */}
        <ellipse cx="60" cy="68" rx="34" ry="38" fill="url(#pico-body)" />
        <ellipse cx="60" cy="78" rx="22" ry="26" fill={BELLY} />

        {/* feet */}
        <ellipse cx="48" cy="104" rx="9" ry="5" fill={BEAK} />
        <ellipse cx="72" cy="104" rx="9" ry="5" fill={BEAK} />

        {/* eyes */}
        <circle cx="47" cy={eyeY} r="7.5" fill="#fff" />
        <circle cx="73" cy={eyeY} r="7.5" fill="#fff" />
        {mood === 'happy' ? (
          <>
            <path d="M42 46 q5 -6 10 0" stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M68 46 q5 -6 10 0" stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx={mood === 'think' ? 49 : 47} cy={eyeY + 1} r="3.4" fill={DARK} />
            <circle cx={mood === 'think' ? 75 : 73} cy={eyeY + 1} r="3.4" fill={DARK} />
          </>
        )}

        {/* beak */}
        <path
          d={mouthOpen ? 'M52 58 h16 l-8 11 z' : 'M52 58 h16 l-8 8 z'}
          fill={BEAK}
          stroke="#d98a26"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {mouthOpen && <ellipse cx="60" cy="66" rx="4" ry="2.6" fill="#c2603a" />}

        {/* brows for mood */}
        {mood === 'sad' && (
          <>
            <path d="M41 36 q5 3 10 0" stroke={DARK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M69 36 q5 3 10 0" stroke={DARK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        )}
        {mood === 'think' && (
          <circle cx="88" cy="34" r="4" fill="#d8e6e0" stroke="#b9cec6" strokeWidth="1.4" />
        )}
      </g>
    </svg>
  );
}
