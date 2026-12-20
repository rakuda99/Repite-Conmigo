import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { TopBar } from '../ui/TopBar';
import MapSession from '../ui/MapSession';
import { allMaps, getMapsProgress, MAPS_EVENT } from '../logic/maps';

export default function MapsPage() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(() => getMapsProgress());
  const [level, setLevel] = useState('all');
  const [active, setActive] = useState(null);

  useEffect(() => {
    const on = () => setProgress(getMapsProgress());
    window.addEventListener(MAPS_EVENT, on);
    return () => window.removeEventListener(MAPS_EVENT, on);
  }, []);

  const maps = useMemo(() => allMaps(), []);
  const levels = useMemo(() => [...new Set(maps.map((m) => m.level))].sort(), [maps]);
  const reviewCount = useMemo(() => maps.filter((m) => progress[m.id]?.needsReview).length, [maps, progress]);
  const shown = useMemo(() => {
    if (level === '__review') return maps.filter((m) => progress[m.id]?.needsReview);
    return level === 'all' ? maps : maps.filter((m) => m.level === level);
  }, [maps, level, progress]);

  const done = maps.filter((m) => progress[m.id]?.isCompleted).length;

  return (
    <div className="rc-screen" style={{ paddingBottom: 90 }}>
      {active && (
        <MapSession
          map={active}
          onClose={() => {
            setActive(null);
            setProgress(getMapsProgress());
          }}
        />
      )}
      <TopBar title="الخرائط البصرية" sub="قاعدة · أمثلة · مصيدة · مراجعة · اختبار" onBack={() => navigate(-1)} />
      <div className="rc-wrap" style={{ paddingTop: 8 }}>
        <div className="rc-card" style={{ padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontWeight: 800 }}>أكملت {done} من {maps.length} خريطة</div>
            <div className="rc-sub" style={{ fontSize: '0.76rem' }}>{Math.round((done / Math.max(1, maps.length)) * 100)}%</div>
          </div>
          <div style={{ height: 8, borderRadius: 6, background: 'var(--surface-2)', overflow: 'hidden', marginTop: 10 }}>
            <div style={{ width: `${Math.round((done / Math.max(1, maps.length)) * 100)}%`, height: '100%', background: 'var(--brand)' }} />
          </div>
          {reviewCount > 0 && (
            <button
              type="button"
              className="rc-btn rc-btn--soft rc-btn--sm"
              data-retry-maps="true"
              style={{ marginTop: 10 }}
              onClick={() => setLevel(level === '__review' ? 'all' : '__review')}
            >
              <RotateCcw size={14} /> إعادة الأخطاء فقط ({reviewCount})
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {['all', ...levels].map((lv) => (
            <button
              key={lv}
              type="button"
              className={`rc-chip ${level === lv ? 'rc-chip--blue' : ''}`}
              data-map-filter={lv}
              style={{ border: 0, cursor: 'pointer', padding: '7px 12px', fontWeight: 700 }}
              onClick={() => setLevel(lv)}
            >
              {lv === 'all' ? 'الكل' : lv}
            </button>
          ))}
          {level === '__review' && (
            <button
              type="button"
              className="rc-chip rc-chip--blue"
              data-map-filter="all"
              style={{ border: 0, cursor: 'pointer', padding: '7px 12px', fontWeight: 700 }}
              onClick={() => setLevel('all')}
            >
              إعادة الأخطاء فقط
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shown.map((m) => {
            const st = progress[m.id] || {};
            return (
              <button
                key={m.id}
                type="button"
                className="rc-row"
                data-map-id={m.id}
                dir="rtl"
                style={{ textAlign: 'right', width: '100%', cursor: 'pointer' }}
                onClick={() => setActive(m)}
              >
                <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)', fontWeight: 900, fontSize: '0.78rem' }}>
                  {m.level}
                </div>
                <div className="rc-row__main">
                  <div className="rc-row__title">{m.title?.ar}</div>
                  <div className="rc-row__sub" dir="ltr" style={{ textAlign: 'left' }}>{m.title?.es}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                    <span className="rc-chip" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>{m.track === 'grammar' ? 'قاعدة' : m.track === 'survival' ? 'أساسيات البقاء' : 'مفردات'}</span>
                    {st.isCompleted && !st.needsReview && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--brand-ink)', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <CheckCircle2 size={13} /> {st.lastScore}%
                      </span>
                    )}
                    {st.needsReview && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--amber-ink)', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <AlertTriangle size={13} /> تحتاج مراجعة ({st.lastAttempt ?? st.lastScore}%)
                      </span>
                    )}
                  </div>
                </div>
                <ChevronLeft size={18} className="rc-row__chev" />
              </button>
            );
          })}
          {!shown.length && (
            <div className="rc-sub" style={{ textAlign: 'center', padding: 20 }}>
              {level === '__review' ? 'لا توجد خرائط تحتاج مراجعة 🎉' : 'لا توجد خرائط بعد.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


