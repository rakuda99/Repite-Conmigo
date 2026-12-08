/* =========================================================================
   MatchBoard.jsx — «اختر الزوج المطابق»
   Pick one Spanish word and one meaning, then press «تحقق». Nothing is matched
   automatically: the learner confirms every pair.
   ========================================================================= */

import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';

const shuffle = (list, seed) => {
  const a = [...list];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export default function MatchBoard({ pairs, onDone }) {
  const left = useMemo(() => shuffle(pairs, 7), [pairs]);
  const right = useMemo(() => shuffle(pairs, 13), [pairs]);

  const [selLeft, setSelLeft] = useState(null);
  const [selRight, setSelRight] = useState(null);
  const [done, setDone] = useState([]);
  const [wrong, setWrong] = useState([]);
  const [mistakes, setMistakes] = useState(0);

  const finish = (nextDone, nextMistakes) => {
    if (nextDone.length === pairs.length) {
      window.setTimeout(
        () => onDone?.(pairs.length - Math.min(nextMistakes, pairs.length), pairs.length),
        300
      );
    }
  };

  const pick = (item, side) => {
    if (done.includes(item.key)) return;
    setWrong([]);
    if (side === 'es') setSelLeft(item.key);
    else setSelRight(item.key);
  };

  const check = () => {
    if (!selLeft || !selRight) return;
    if (selLeft === selRight) {
      const next = [...done, selLeft];
      setDone(next);
      setSelLeft(null);
      setSelRight(null);
      finish(next, mistakes);
    } else {
      setWrong([selLeft, selRight]);
      setMistakes((m) => m + 1);
    }
  };

  const cell = (item, side) => {
    const isDone = done.includes(item.key);
    const selected = (side === 'es' ? selLeft : selRight) === item.key;
    const isWrong = wrong.includes(item.key);
    return (
      <button
        key={`${side}-${item.key}`}
        data-match-key={item.key}
        data-match-side={side}
        data-selected={selected ? 'true' : undefined}
        type="button"
        disabled={isDone}
        onClick={() => pick(item, side)}
        style={{
          minHeight: 48,
          padding: '9px 10px',
          borderRadius: 'var(--r-sm)',
          /* a clear 2px ring + deeper tint, never near-white */
          border: `2px solid ${
            isWrong ? 'var(--red)' : selected ? 'var(--brand)' : isDone ? 'transparent' : 'var(--line-2)'
          }`,
          background: isWrong
            ? 'var(--red-soft)'
            : selected
              ? 'color-mix(in srgb, var(--brand) 24%, var(--surface))'
              : isDone
                ? 'var(--surface-2)'
                : 'var(--surface)',
          color: isWrong ? 'var(--red-ink)' : selected ? 'var(--brand-on-light)' : isDone ? 'var(--ink-3)' : 'var(--ink)',
          fontFamily: 'inherit',
          fontWeight: selected || isDone ? 800 : 700,
          fontSize: '0.86rem',
          cursor: isDone ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          textAlign: side === 'es' ? 'left' : 'right',
          direction: side === 'es' ? 'ltr' : 'rtl',
          boxShadow: selected ? '0 0 0 3px var(--brand-ring)' : 'none',
          transform: selected ? 'scale(1.01)' : 'none',
          transition: 'background 120ms ease, border-color 120ms ease',
        }}
      >
        <span style={{ flex: 1 }}>{side === 'es' ? item.es : item.ar}</span>
        {isDone && <Check size={15} style={{ color: 'var(--brand)' }} />}
        {isWrong && <X size={15} style={{ color: 'var(--red)' }} />}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {left.map((item) => cell(item, 'es'))}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {right.map((item) => cell(item, 'ar'))}
        </div>
      </div>

      <button
        type="button"
        data-match-check="true"
        className="rc-btn rc-btn--primary rc-btn--block"
        disabled={!selLeft || !selRight}
        onClick={check}
        style={{ opacity: selLeft && selRight ? 1 : 0.55 }}
      >
        تحقق
      </button>
    </div>
  );
}
