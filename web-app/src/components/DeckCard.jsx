import React, { useMemo } from 'react';
import { MoreVertical, Star, Flame } from 'lucide-react';
import { readSrs, srsKey } from '../logic/srs';

const titleOf = (deck) =>
  deck?.title?.['ar-SA'] || deck?.title?.['en-US'] || (typeof deck?.title === 'string' ? deck.title : '') || 'بدون عنوان';

/** Compact deck row with real SRS progress. */
export const DeckCard = ({ deck, isFav, isDaily, onOpen, onMenu, onFavorite }) => {
  const sentences = deck?.sentences || [];
  const total = sentences.length;

  const { learned, pct } = useMemo(() => {
    if (!total) return { learned: 0, pct: 0 };
    const { cards } = readSrs();
    let ok = 0;
    sentences.forEach((s) => {
      const st = cards[srsKey(s?.es || s?.text || s?.translation)];
      if (st && (st.b || 1) >= 3) ok += 1;
    });
    return { learned: ok, pct: Math.round((ok / total) * 100) };
  }, [deck?.id, total, sentences]);

  return (
    <div className="rc-deck" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' ? onOpen() : null)}>
      <div className="rc-deck__top">
        <div className="rc-deck__emoji">{deck?.icon || (isDaily ? '🗣️' : '📘')}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="rc-deck__title">
            {titleOf(deck)} {isDaily && <Flame size={14} style={{ color: 'var(--amber)', verticalAlign: '-2px' }} />}
          </div>
          <div className="rc-deck__meta">
            <span>{total} بطاقة</span>
            <span className="dot" />
            <span>{learned} مُتقنة</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="rc-iconbtn"
            aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            onClick={onFavorite}
            style={{ width: 38, height: 38 }}
          >
            <Star size={18} color={isFav ? 'var(--amber)' : 'var(--ink-3)'} fill={isFav ? 'var(--amber)' : 'none'} />
          </button>
          <button type="button" className="rc-iconbtn" aria-label="خيارات المجموعة" onClick={onMenu} style={{ width: 38, height: 38 }}>
            <MoreVertical size={18} />
          </button>
        </div>
      </div>

      <div className="rc-deck__foot">
        <div className="rc-progress">
          <div className="rc-progress__bar" style={{ width: `${pct}%` }} />
        </div>
        <span className="rc-deck__pct rc-num">{pct}%</span>
      </div>
    </div>
  );
};
