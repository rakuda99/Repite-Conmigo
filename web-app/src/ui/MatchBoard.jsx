/* =========================================================================
   MatchBoard.jsx — «اختر الزوج المطابق»: tap a Spanish word, then its meaning.
   The board owns its own taps; the lesson only hears the final outcome.
   ========================================================================= */

import React, { useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';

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

  const [pickedLeft, setPickedLeft] = useState(null);
  const [done, setDone] = useState([]);
  const [wrong, setWrong] = useState([]);
  const [mistakes, setMistakes] = useState(0);
  /* a ref mirrors the pick so two taps in the same frame still pair up */
  const pickedRef = useRef(null);

  const finish = (nextDone, nextMistakes) => {
    if (nextDone.length === pairs.length) {
      window.setTimeout(
        () => onDone?.(pairs.length - Math.min(nextMistakes, pairs.length), pairs.length),
        320
      );
    }
  };

  const tapLeft = (item) => {
    if (done.includes(item.key)) return;
    pickedRef.current = item.key;
    setPickedLeft(item.key);
    setWrong([]);
  };

  const tapRight = (item) => {
    const picked = pickedRef.current;
    if (!picked || done.includes(item.key)) return;
    if (item.key === picked) {
      const next = [...done, item.key];
      setDone(next);
      pickedRef.current = null;
      setPickedLeft(null);
      finish(next, mistakes);
    } else {
      setWrong([picked, item.key]);
      setMistakes((m) => m + 1);
      window.setTimeout(() => setWrong([]), 420);
    }
  };

  const cell = (item, side) => {
    const isDone = done.includes(item.key);
    const isPicked = pickedLeft === item.key;
    const isWrong = wrong.includes(item.key);
    return (
      <button
        key={`${side}-${item.key}`}
        data-match-key={item.key}
        data-match-side={side}
        type="button"
        disabled={isDone}
        onClick={() => (side === 'es' ? tapLeft(item) : tapRight(item))}
        style={{
          minHeight: 46,
          padding: '8px 10px',
          borderRadius: 'var(--r-sm)',
          border: `1.5px solid ${
            isWrong ? 'var(--red)' : isPicked ? 'var(--brand)' : isDone ? 'transparent' : 'var(--line-2)'
          }`,
          background: isWrong
            ? 'var(--red-soft)'
            : isPicked
              ? 'var(--brand-soft)'
              : isDone
                ? 'var(--surface-2)'
                : 'var(--surface)',
          color: isDone ? 'var(--ink-3)' : 'var(--ink)',
          fontFamily: 'inherit',
          fontWeight: 700,
          fontSize: '0.86rem',
          cursor: isDone ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          textAlign: side === 'es' ? 'left' : 'right',
          direction: side === 'es' ? 'ltr' : 'rtl',
        }}
      >
        <span style={{ flex: 1 }}>{side === 'es' ? item.es : item.ar}</span>
        {isDone && <Check size={15} style={{ color: 'var(--brand)' }} />}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {left.map((item) => cell(item, 'es'))}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {right.map((item) => cell(item, 'ar'))}
      </div>
    </div>
  );
}
