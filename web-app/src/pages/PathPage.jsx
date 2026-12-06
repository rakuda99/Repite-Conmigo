import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Flame,
  Target,
  Star,
  Lock,
  Check,
  ChevronLeft,
  Sparkles,
  Trophy,
  BookOpen,
  MoreHorizontal,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { ProgressRing } from '../ui/ProgressRing';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../ui/Toast';
import { useDecks } from '../logic/useDecks';
import { getSavedCustomWords } from '../logic/storage';
import { useProgress } from '../logic/useProgress';
import { getXPInfo, XP_EVENT } from '../logic/xp';
import { buildUnits, readPath, nextStep, isLessonUnlocked, unitProgress, PATH_EVENT } from '../logic/path';
import { buildQuests } from '../logic/quests';
import { isWord } from '../logic/wordClassifier';
import { LessonPage } from './LessonPage';

const deckTitle = (d) =>
  d?.title?.['ar-SA'] || d?.title?.['en-US'] || (typeof d?.title === 'string' ? d.title : '') || 'بدون عنوان';

export const PathPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const metrics = useProgress();
  const { allDecks } = useDecks([]);
  const [savedWords, setSavedWords] = useState(() => getSavedCustomWords());
  const [libraryDecks, setLibraryDecks] = useState([]);
  const [tick, setTick] = useState(0);
  const [session, setSession] = useState(null);
  const [xp, setXp] = useState(() => getXPInfo());

  /* The bundled library is big (1.6 MB) — load it after first paint so the
     path can include the built-in decks without slowing the entry bundle. */
  useEffect(() => {
    let cancelled = false;
    import('../library.json')
      .then((mod) => {
        if (cancelled) return;
        const data = mod.default || mod;
        const words = (Array.isArray(data) ? data : [])
          .filter((d) => d?.sentences?.length)
          .map((deck) => {
            const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || '';
            return { ...deck, sentences: deck.sentences.filter((s) => isWord(s, title)) };
          })
          .filter((d) => d.sentences.length >= 8)
          .slice(0, 12);
        setLibraryDecks(words);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const refresh = () => setSavedWords(getSavedCustomWords());
    window.addEventListener('repite_words_updated', refresh);
    window.addEventListener('repite_decks_updated', refresh);
    return () => {
      window.removeEventListener('repite_words_updated', refresh);
      window.removeEventListener('repite_decks_updated', refresh);
    };
  }, []);

  useEffect(() => {
    const bump = () => {
      setTick((t) => t + 1);
      setXp(getXPInfo());
    };
    window.addEventListener(PATH_EVENT, bump);
    window.addEventListener(XP_EVENT, bump);
    return () => {
      window.removeEventListener(PATH_EVENT, bump);
      window.removeEventListener(XP_EVENT, bump);
    };
  }, []);

  const decks = useMemo(() => {
    const mainDeck = {
      id: 'custom_words_main',
      title: { 'ar-SA': 'مجموعة الكلمات', 'en-US': 'My Words' },
      icon: '📚',
      isMainWordsDeck: true,
      sentences: savedWords,
    };
    const seen = new Set();
    return [mainDeck, ...allDecks, ...libraryDecks].filter((d) => {
      const id = d?.id || deckTitle(d);
      if (seen.has(id)) return false;
      seen.add(id);
      return (d?.sentences || []).length > 0;
    });
  }, [allDecks, savedWords, libraryDecks]);

  const pathState = useMemo(() => readPath(), [tick]);
  const units = useMemo(() => buildUnits(decks), [decks, tick]);
  const step = useMemo(() => nextStep(units, pathState), [units, pathState]);
  const quests = useMemo(() => buildQuests(), [tick, xp]);

  const openLesson = useCallback((unit, lessonIndex) => {
    setSession({ unit, lessonIndex });
  }, []);

  const openNext = useCallback(() => {
    const fresh = readPath();
    const freshUnits = buildUnits(decks);
    const next = nextStep(freshUnits, fresh);
    if (next && next.kind !== 'reviewAll') setSession({ unit: next.unit, lessonIndex: next.lessonIndex });
    else setSession(null);
  }, [decks]);

  if (session) {
    return (
      <LessonPage
        unit={session.unit}
        lessonIndex={session.lessonIndex}
        onExit={() => setSession(null)}
        onNext={openNext}
      />
    );
  }

  const goalPct = metrics.goalPct || 0;

  return (
    <div className="rc-screen">
      <TopBar
        title={`المستوى ${xp.level}`}
        sub={`${xp.into} من ${xp.need} XP · المجموع ${xp.total}`}
        action={
          <button type="button" className="rc-iconbtn rc-iconbtn--solid" onClick={() => navigate('/dashboard')} aria-label="لوحة اليوم">
            <MoreHorizontal size={20} />
          </button>
        }
      />

      <div className="rc-wrap" style={{ paddingTop: 10 }}>
        {/* ---------- hero: one obvious next step ---------- */}
        <section className="rc-hero rc-slide-up">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'relative', zIndex: 1 }}>
            <ProgressRing value={metrics.reviewsToday} max={metrics.goal} size={78} thickness={7}>
              <div style={{ fontSize: '1.05rem', fontWeight: 800 }} className="rc-num">
                {metrics.reviewsToday}
              </div>
              <div style={{ fontSize: '0.58rem', opacity: 0.85, fontWeight: 700 }}>من {metrics.goal}</div>
            </ProgressRing>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, opacity: 0.85 }}>
                {step ? (step.kind === 'test' ? 'اختبار الوحدة القادم' : 'الدرس القادم') : 'كل الدروس مكتملة'}
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, lineHeight: 1.3, marginTop: 2 }}>
                {step ? `${step.unit.title} · ${step.lessonIndex === 'test' ? 'اختبار' : `الدرس ${Number(step.lessonIndex) + 1}`}` : 'أضف محتوى جديدًا'}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800 }}>
                  <Flame size={12} /> {metrics.streak} يوم
                </span>
                <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800 }}>
                  <Sparkles size={12} /> {xp.todayXP} XP اليوم
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="rc-hero__btn"
            style={{ marginTop: 14, width: '100%' }}
            onClick={() => {
              if (step && step.kind !== 'reviewAll') openLesson(step.unit, step.lessonIndex);
              else navigate('/words');
            }}
          >
            <Play size={17} fill="currentColor" />
            {step ? 'ابدأ الآن' : 'أضف كلمة لتبدأ'}
            <ChevronLeft size={17} />
          </button>
        </section>

        {/* ---------- daily quests ---------- */}
        <div className="rc-section">
          <div className="rc-section__title">
            <Trophy size={16} /> مهام اليوم
          </div>
          <span className="rc-chip rc-chip--brand">{quests.quests.filter((q) => q.done).length}/3</span>
        </div>
        <div className="rc-stack rc-gap-8" style={{ marginBottom: 18 }}>
          {quests.quests.map((q) => (
            <div key={q.id} className="rc-card" style={{ padding: 12 }}>
              <div className="rc-row-between" style={{ marginBottom: 6 }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>{q.label}</span>
                <span className="rc-num" style={{ fontSize: '0.78rem', fontWeight: 800, color: q.done ? 'var(--brand)' : 'var(--ink-3)' }}>
                  {q.current}/{q.target}
                </span>
              </div>
              <div className="rc-progress" style={{ height: 6 }}>
                <div className="rc-progress__bar" style={{ width: `${q.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* ---------- path ---------- */}
        <div className="rc-section">
          <div className="rc-section__title">
            <BookOpen size={16} /> مسارك
          </div>
        </div>

        {units.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={26} />}
            title="لا يوجد مسار بعد"
            text="أضف كلمات أو استورد مجموعة، وسنبني لك مسارًا تلقائيًا من دروس قصيرة."
            action={
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => navigate('/words')}>
                إضافة كلمات
              </button>
            }
          />
        ) : (
          <div className="rc-stack rc-gap-12">
            {units.map((unit) => {
              const prog = unitProgress(unit, pathState);
              const unlocked = unit.index === 0 || pathState.units[units[unit.index - 1]?.id]?.test?.passed;
              return (
                <div key={unit.id} className="rc-card" style={{ opacity: unlocked ? 1 : 0.62 }}>
                  <div className="rc-row-between" style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <div className="rc-deck__emoji" style={{ width: 38, height: 38, fontSize: 18 }}>
                        {unit.emoji}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="rc-deck__title" style={{ fontSize: '0.94rem' }}>
                          {unit.title}
                        </div>
                        <div className="rc-deck__meta">
                          {prog.done}/{prog.total} دروس · {unit.cards.length} بطاقة
                        </div>
                      </div>
                    </div>
                    {prog.testPassed ? (
                      <span className="rc-chip rc-chip--brand">
                        <Check size={13} /> مكتملة
                      </span>
                    ) : unlocked ? (
                      <span className="rc-chip rc-chip--blue">{prog.pct}%</span>
                    ) : (
                      <span className="rc-chip">
                        <Lock size={13} />
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {unit.lessons.map((lesson) => {
                      const rec = pathState.units[unit.id]?.lessons?.[lesson.index];
                      const lessonUnlocked = isLessonUnlocked(unit, lesson.index, units, pathState);
                      const isNext = step && step.unit?.id === unit.id && step.lessonIndex === lesson.index;
                      const done = Boolean(rec?.done);
                      return (
                        <button
                          key={lesson.index}
                          type="button"
                          onClick={() => {
                            if (!lessonUnlocked) {
                              toast.show('أكمل الدرس السابق أولًا', 'error');
                              return;
                            }
                            openLesson(unit, lesson.index);
                          }}
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: '50%',
                            border: isNext ? '2px solid var(--brand)' : '1px solid var(--line)',
                            background: done ? 'var(--brand)' : lessonUnlocked ? 'var(--surface)' : 'var(--surface-2)',
                            color: done ? '#fff' : lessonUnlocked ? 'var(--ink)' : 'var(--ink-3)',
                            display: 'grid',
                            placeItems: 'center',
                            cursor: lessonUnlocked ? 'pointer' : 'not-allowed',
                            fontWeight: 800,
                            boxShadow: isNext ? '0 0 0 4px var(--brand-ring)' : 'none',
                          }}
                          aria-label={`الدرس ${lesson.index + 1}`}
                        >
                          {done ? <Check size={20} /> : !lessonUnlocked ? <Lock size={16} /> : lesson.index + 1}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        const unlockedTest = unit.lessons.every((l) => pathState.units[unit.id]?.lessons?.[l.index]?.done);
                        if (!unlockedTest) {
                          toast.show('أكمل كل دروس الوحدة لفتح الاختبار', 'error');
                          return;
                        }
                        openLesson(unit, 'test');
                      }}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        border: '1px dashed var(--line-2)',
                        background: prog.testPassed ? 'var(--amber-soft)' : 'var(--surface-2)',
                        color: prog.testPassed ? 'var(--amber-ink)' : 'var(--ink-3)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                      aria-label="اختبار الوحدة"
                    >
                      <Trophy size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ height: 12 }} />
      </div>
    </div>
  );
};
