import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Target, Award, Clock, TrendingUp, Sparkles, ChevronLeft } from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { ProgressRing } from '../ui/ProgressRing';
import { StatTile, BarChart } from '../ui/StatTile';
import { EmptyState } from '../ui/EmptyState';
import { useProgress, useWeekSeries } from '../logic/useProgress';
import { weakestWords, setGoal } from '../logic/srs';
import { LearningPage } from './LearningPage';

const formatMinutes = (sec) => {
  const m = Math.round((Number(sec) || 0) / 60);
  if (m < 60) return `${m}`;
  const h = Math.floor(m / 60);
  return `${h}.${Math.round((m % 60) / 6)}`;
};

export const ProgressPage = () => {
  const navigate = useNavigate();
  const m = useProgress();
  const week = useWeekSeries(7);
  const [session, setSession] = useState(null);

  const weak = useMemo(() => weakestWords(5), [m.reviewsTotal]);

  const reviewWeak = useCallback(() => {
    if (!weak.length) return;
    setSession({
      id: 'srs_weak',
      title: { 'ar-SA': 'أضعف الكلمات', 'en-US': 'Weak words' },
      isSrsSession: true,
      sentences: weak.map((w) => ({ es: w.es, ar: w.ar })),
    });
  }, [weak]);

  if (session) return <LearningPage deck={session} onBack={() => setSession(null)} />;

  const isEmpty = m.reviewsTotal === 0;

  return (
    <div className="rc-screen">
      <TopBar title="تقدّمي" sub="أرقام حقيقية من مراجعاتك" onBack={() => navigate(-1)} />

      <div className="rc-wrap" style={{ paddingTop: 10 }}>
        {isEmpty ? (
          <div className="rc-card" style={{ marginBottom: 16 }}>
            <EmptyState
              icon={<Sparkles size={26} />}
              title="لا توجد مراجعات بعد"
              text="ستظهر هنا سلسلة أيامك، دقتك، ونشاطك الأسبوعي بمجرد أن تبدأ أول جلسة دراسة."
              action={
                <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => navigate('/')}>
                  ابدأ الآن
                </button>
              }
            />
          </div>
        ) : (
          <>
            {/* Goal + streak hero */}
            <section className="rc-hero" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'relative', zIndex: 1 }}>
                <ProgressRing value={m.reviewsToday} max={m.goal} size={88} thickness={8}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800 }} className="rc-num">
                    {m.goalPct}%
                  </div>
                </ProgressRing>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, opacity: 0.85 }}>هدف اليوم</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }}>
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="rc-num">
                      {m.reviewsToday} / {m.goal}
                    </span>{' '}
                    مراجعة
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 800, display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <Flame size={13} /> {m.streak} يوم
                    </span>
                    <span style={{ background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 800, display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <Award size={13} /> أفضل {m.bestStreak}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <div className="rc-statgrid" style={{ marginBottom: 16 }}>
              <StatTile icon={<TrendingUp size={16} />} value={m.accuracy} suffix="%" label="دقة الإجابات" tone="brand" />
              <StatTile icon={<Target size={16} />} value={m.learned} label="كلمة مُتقنة" tone="blue" />
              <StatTile icon={<Award size={16} />} value={m.reviewsTotal} label="إجمالي المراجعات" tone="purple" />
              <StatTile icon={<Clock size={16} />} value={formatMinutes(m.secondsToday)} suffix="د" label="دقائق اليوم" tone="amber" />
            </div>

            <div className="rc-section">
              <div className="rc-section__title">نشاط الأسبوع</div>
              <span className="rc-chip rc-chip--brand">{week.reduce((a, d) => a + d.value, 0)} مراجعة</span>
            </div>
            <div className="rc-card" style={{ marginBottom: 16 }}>
              <BarChart data={week} />
            </div>

            <div className="rc-section">
              <div className="rc-section__title">أضعف الكلمات</div>
              {weak.length > 0 && (
                <button type="button" className="rc-section__link" onClick={reviewWeak}>
                  راجعها الآن
                </button>
              )}
            </div>

            {weak.length === 0 ? (
              <div className="rc-card" style={{ marginBottom: 16 }}>
                <EmptyState compact icon={<Sparkles size={22} />} title="لا كلمات صعبة" text="كل ما راجعته حتى الآن كان جيداً." />
              </div>
            ) : (
              <div className="rc-card rc-card--flush" style={{ marginBottom: 16 }}>
                {weak.map((w) => (
                  <div className="rc-row" key={w.key} style={{ cursor: 'default' }}>
                    <div className="rc-row__main">
                      <div className="rc-row__title rc-es" style={{ fontSize: '0.98rem' }}>
                        {w.es}
                      </div>
                      <div className="rc-row__sub">{w.ar || 'بدون ترجمة'}</div>
                    </div>
                    <span className="rc-chip rc-chip--red">
                      {w.bad === 1 ? 'خطأ واحد' : `${w.bad} أخطاء`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="rc-section">
              <div className="rc-section__title">الهدف اليومي</div>
            </div>
            <div className="rc-card" style={{ marginBottom: 24 }}>
              <div className="rc-sub" style={{ marginBottom: 10 }}>
                اختر عدد المراجعات التي تريد إنجازها كل يوم.
              </div>
              <div className="rc-scroll-x">
                {[10, 20, 30, 50].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`rc-chip${m.goal === g ? ' rc-chip--brand' : ''}`}
                    style={{ height: 38, padding: '0 18px', fontSize: '0.85rem', cursor: 'pointer' }}
                    onClick={() => setGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <button type="button" className="rc-btn rc-btn--ghost rc-btn--block" onClick={() => navigate('/more')} style={{ marginBottom: 8 }}>
          العودة إلى المزيد
          <ChevronLeft size={17} />
        </button>
      </div>
    </div>
  );
};
