import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Target,
  Play,
  Sparkles,
  MessageSquare,
  Layers,
  List,
  Volume2,
  Plus,
  Moon,
  Sun,
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  Headphones,
  TrendingUp,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { ProgressRing } from '../ui/ProgressRing';
import { EmptyState } from '../ui/EmptyState';
import { useProgress } from '../logic/useProgress';
import { useDecks } from '../logic/useDecks';
import { getSavedCustomWords, saveWordToCustomWords } from '../logic/storage';
import { playTTS } from '../logic/speech';
import { getThemePref, setThemePref } from '../logic/theme';
import { readSrs, srsKey, dueSession } from '../logic/srs';

/* the study surface pulls in speech/pronunciation (Firebase) — keep it out of the entry bundle */
const LearningPage = lazy(() => import('./LearningPage').then((m) => ({ default: m.LearningPage })));

const StudyFallback = () => (
  <div className="rc-screen" style={{ display: 'grid', placeItems: 'center' }}>
    <div className="spinner" />
  </div>
);

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const todayLabel = () => {
  const d = new Date();
  return `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
};

const deckTitle = (deck) =>
  deck?.title?.['ar-SA'] || deck?.title?.['en-US'] || (typeof deck?.title === 'string' ? deck.title : '') || 'بدون عنوان';

const deckProgress = (deck) => {
  const cards = deck?.sentences || [];
  const total = cards.length;
  if (!total) return { total: 0, learned: 0, pct: 0 };
  const { cards: stateCards } = readSrs();
  let learned = 0;
  cards.forEach((c) => {
    const key = srsKey(c?.es || c?.text || c?.translation);
    const st = stateCards[key];
    if (st && (st.b || 1) >= 3) learned += 1;
  });
  return { total, learned, pct: Math.round((learned / total) * 100) };
};

export const HomePage = () => {
  const navigate = useNavigate();
  const metrics = useProgress();
  const { allDecks } = useDecks([]);
  const [savedWords, setSavedWords] = useState(() => getSavedCustomWords());
  const [session, setSession] = useState(null);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const refresh = () => setSavedWords(getSavedCustomWords());
    window.addEventListener('repite_words_updated', refresh);
    window.addEventListener('repite_decks_updated', refresh);
    return () => {
      window.removeEventListener('repite_words_updated', refresh);
      window.removeEventListener('repite_decks_updated', refresh);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    setThemePref(next);
    setIsDark(next === 'dark');
    if (getThemePref() !== next) setIsDark(next === 'dark');
  }, []);

  /* keep the toggle icon in sync with the real theme state */
  useEffect(() => {
    const sync = (e) => {
      if (e && e.detail && typeof e.detail.isDark === 'boolean') setIsDark(e.detail.isDark);
      else setIsDark(document.documentElement.classList.contains('dark'));
    };
    window.addEventListener('repite_theme', sync);
    sync();
    return () => window.removeEventListener('repite_theme', sync);
  }, []);

  const mainWordsDeck = useMemo(
    () => ({
      id: 'custom_words_main',
      title: { 'ar-SA': 'مجموعة الكلمات', 'en-US': 'My Words' },
      icon: '📚',
      isMainWordsDeck: true,
      sentences: savedWords,
    }),
    [savedWords]
  );

  const studyDecks = useMemo(() => {
    const seen = new Set();
    return [mainWordsDeck, ...allDecks].filter((d) => {
      const id = d?.id || deckTitle(d);
      if (seen.has(id)) return false;
      seen.add(id);
      return (d?.sentences || []).length > 0;
    });
  }, [mainWordsDeck, allDecks]);

  const startDueReview = useCallback(() => {
    let cards = dueSession(20);
    if (cards.length === 0) {
      // Nothing scheduled yet → seed from saved words so the CTA always works.
      cards = savedWords.slice(0, 20).map((w) => ({ es: w.es, ar: w.ar, item: w }));
    }
    if (cards.length === 0) return;
    playTTS(cards[0].es, 'es-ES');
    setSession({
      id: 'srs_session',
      title: { 'ar-SA': 'مراجعة اليوم', 'en-US': 'Today review' },
      isSrsSession: true,
      sentences: cards,
    });
  }, [savedWords]);

  const startDeck = useCallback((deck) => {
    setSession(deck);
  }, []);

  const wordOfDay = useMemo(() => {
    const pool = savedWords.length ? savedWords : studyDecks[0]?.sentences || [];
    if (!pool.length) return null;
    const seed = new Date().getDate() + new Date().getMonth() * 31;
    return pool[seed % pool.length];
  }, [savedWords, studyDecks]);

  const [savedToday, setSavedToday] = useState(false);

  if (session) {
    return (
      <Suspense fallback={<StudyFallback />}>
        <LearningPage deck={session} onBack={() => setSession(null)} />
      </Suspense>
    );
  }

  const primaryLabel = metrics.due > 0 ? `مراجعة مستحقة (${metrics.due})` : studyDecks.length ? 'ابدأ الدراسة' : 'أضف أول كلمة';
  const primaryAction = () => {
    if (metrics.due > 0 || savedWords.length > 0) startDueReview();
    else navigate('/words');
  };

  return (
    <div className="rc-screen">
      <TopBar
        title="أهلاً بك 👋"
        sub={todayLabel()}
        action={
          <button
            type="button"
            className="rc-iconbtn rc-iconbtn--solid"
            onClick={toggleTheme}
            aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        }
      />

      <div className="rc-wrap" style={{ paddingTop: 12 }}>
        {/* ---------- Hero / daily goal ---------- */}
        <section className="rc-hero rc-slide-up">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'relative', zIndex: 1 }}>
            <ProgressRing value={metrics.reviewsToday} max={metrics.goal} size={92} thickness={8}>
              <div style={{ fontSize: '1.28rem', fontWeight: 800 }} className="rc-num">
                {metrics.reviewsToday}
              </div>
              <div style={{ fontSize: '0.62rem', opacity: 0.85, fontWeight: 700 }}>من {metrics.goal}</div>
            </ProgressRing>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, opacity: 0.85, letterSpacing: 0.3 }}>
                هدف اليوم
              </div>
              <div style={{ fontSize: '1.28rem', fontWeight: 800, margin: '2px 0 6px', lineHeight: 1.25 }}>
                {metrics.reviewsToday === 0
                  ? 'لنبدأ جلسة قصيرة'
                  : metrics.goalPct >= 100
                    ? 'أحسنت! أكملت هدفك 🎉'
                    : `${Math.max(0, metrics.goal - metrics.reviewsToday)} مراجعة حتى هدفك`}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: 'rgba(255,255,255,0.18)',
                    padding: '3px 9px',
                    borderRadius: 99,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                  }}
                >
                  <Flame size={13} /> {metrics.streak} أيام متتالية
                </span>
                {metrics.due > 0 && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(255,255,255,0.18)',
                      padding: '3px 9px',
                      borderRadius: 99,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                    }}
                  >
                    <Target size={13} /> {metrics.due} مستحقة
                  </span>
                )}
              </div>
            </div>
          </div>

          <button type="button" className="rc-hero__btn" onClick={primaryAction} style={{ marginTop: 16, width: '100%' }}>
            <Play size={17} fill="currentColor" />
            {primaryLabel}
            <ChevronLeft size={17} />
          </button>
        </section>

        {/* ---------- Quick actions ---------- */}
        <div className="rc-section">
          <div className="rc-section__title">ابدأ من هنا</div>
        </div>
        <div className="rc-quick">
          <button type="button" className="rc-quick__item" onClick={() => navigate('/words')}>
            <div className="rc-quick__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              <Plus size={19} />
            </div>
            <div>
              <div className="rc-quick__label">كلمات جديدة</div>
              <div className="rc-quick__meta">{savedWords.length} كلمة محفوظة</div>
            </div>
          </button>

          <button type="button" className="rc-quick__item" onClick={() => navigate('/sentences')}>
            <div className="rc-quick__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <MessageSquare size={19} />
            </div>
            <div>
              <div className="rc-quick__label">الجمل اليومية</div>
              <div className="rc-quick__meta">تعبيرات مستخدمة</div>
            </div>
          </button>

          <button type="button" className="rc-quick__item" onClick={() => navigate('/stories')}>
            <div className="rc-quick__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Layers size={19} />
            </div>
            <div>
              <div className="rc-quick__label">قصص للقراءة</div>
              <div className="rc-quick__meta">قراءة + استماع</div>
            </div>
          </button>

          <button type="button" className="rc-quick__item" onClick={() => navigate('/listen')}>
            <div className="rc-quick__icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber-ink)' }}>
              <Headphones size={19} />
            </div>
            <div>
              <div className="rc-quick__label">وضع الاستماع</div>
              <div className="rc-quick__meta">اسمع واختر المعنى</div>
            </div>
          </button>

          <button type="button" className="rc-quick__item" onClick={() => navigate('/verbs')}>
            <div className="rc-quick__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <List size={19} />
            </div>
            <div>
              <div className="rc-quick__label">الأفعال</div>
              <div className="rc-quick__meta">تصريف وأمثلة</div>
            </div>
          </button>

          <button type="button" className="rc-quick__item" onClick={() => navigate('/progress')}>
            <div className="rc-quick__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <TrendingUp size={19} />
            </div>
            <div>
              <div className="rc-quick__label">تقدّمي</div>
              <div className="rc-quick__meta">دقة وسلسلة أيام</div>
            </div>
          </button>
        </div>

        {/* ---------- Word of the day ---------- */}
        {wordOfDay && (
          <>
            <div className="rc-section">
              <div className="rc-section__title">
                <Sparkles size={16} color="var(--amber)" /> كلمة اليوم
              </div>
            </div>
            <div className="rc-card rc-slide-up">
              <div className="rc-row-between">
                <div style={{ minWidth: 0 }}>
                  <div className="rc-es" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                    {wordOfDay.es}
                  </div>
                  <div className="rc-sub" style={{ marginTop: 2 }}>
                    {wordOfDay.ar || 'بدون ترجمة'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="rc-iconbtn rc-iconbtn--solid"
                    onClick={() => playTTS(wordOfDay.es, 'es-ES')}
                    aria-label="استماع"
                  >
                    <Volume2 size={19} />
                  </button>
                  <button
                    type="button"
                    className="rc-iconbtn rc-iconbtn--solid"
                    disabled={savedToday}
                    onClick={() => {
                      saveWordToCustomWords(wordOfDay.es, wordOfDay.ar || '');
                      setSavedToday(true);
                      setSavedWords(getSavedCustomWords());
                    }}
                    aria-label="حفظ في كلماتي"
                    style={savedToday ? { opacity: 0.5 } : undefined}
                  >
                    <Plus size={19} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ---------- Continue learning ---------- */}
        <div className="rc-section">
          <div className="rc-section__title">
            <BookOpen size={16} /> متابعة التعلم
          </div>
          <button type="button" className="rc-section__link" onClick={() => navigate('/words')}>
            عرض الكل
          </button>
        </div>

        {studyDecks.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={26} />}
            title="لا توجد مجموعات بعد"
            text="أضف أول كلمة إسبانية أو استورد ملفًا لتبدأ التعلم."
            action={
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => navigate('/words')}>
                إضافة كلمة
              </button>
            }
          />
        ) : (
          <div className="rc-stack rc-gap-10">
            {studyDecks.slice(0, 3).map((deck) => {
              const p = deckProgress(deck);
              return (
                <button key={deck.id || deckTitle(deck)} type="button" className="rc-deck" onClick={() => startDeck(deck)}>
                  <div className="rc-deck__top">
                    <div className="rc-deck__emoji">{deck.icon || '📘'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="rc-deck__title">{deckTitle(deck)}</div>
                      <div className="rc-deck__meta">
                        <span>{p.total} بطاقة</span>
                        <span className="dot" />
                        <span>{p.learned} مُتقنة</span>
                      </div>
                    </div>
                    <ArrowLeft size={18} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
                  </div>
                  <div className="rc-deck__foot">
                    <div className="rc-progress">
                      <div className="rc-progress__bar" style={{ width: `${p.pct}%` }} />
                    </div>
                    <span className="rc-deck__pct rc-num">{p.pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ height: 8 }} />
      </div>
    </div>
  );
};
