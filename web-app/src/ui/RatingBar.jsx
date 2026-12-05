import React from 'react';

const OPTIONS = [
  { q: 0, label: 'أعِد', hint: 'الآن', cls: 'again', keys: ['1'] },
  { q: 1, label: 'صعب', hint: 'قريب', cls: 'hard', keys: ['2'] },
  { q: 2, label: 'جيد', hint: 'غداً', cls: 'good', keys: ['3'] },
  { q: 3, label: 'سهل', hint: 'أبعد', cls: 'easy', keys: ['4'] },
];

/** 4-way self assessment. Keyboard 1-4 works when not typing. */
export function RatingBar({ onRate, disabled = false }) {
  return (
    <div className="rc-rate" role="group" aria-label="قيّم تذكّرك">
      {OPTIONS.map((o) => (
        <button
          key={o.q}
          type="button"
          className={`rc-rate__btn rc-rate__btn--${o.cls}`}
          disabled={disabled}
          onClick={() => onRate(o.q)}
          aria-label={`${o.label} (${o.hint})`}
        >
          <span>{o.label}</span>
          <small>{o.hint}</small>
        </button>
      ))}
    </div>
  );
}

export const RATING_OPTIONS = OPTIONS;
