import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Flame,
  Lock,
  Check,
  ChevronLeft,
  ChevronDown,
  Sparkles,
  Trophy,
  BookOpen,
  Lightbulb,
  ShieldCheck,
  Target,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { ProgressRing } from '../ui/ProgressRing';
import { Sheet } from '../ui/Sheet';
import { useToast } from '../ui/Toast';
import { LEVELS } from '../data/syllabus';
import { useDecks } from '../logic/useDecks';
import { getSavedCustomWords } from '../logic/storage';
import { useProgress } from '../logic/useProgress';
import { getXPInfo, XP_EVENT } from '../logic/xp';
import {
  buildUnits,
  readPath,
  nextStep,
  isLessonUnlocked,
  isUnitUnlocked,
  needsCheckpoint,
  isLessonStarted,
  unitProgress,
  PATH_EVENT,
} from '../logic/path';
import { buildQuests } from '../logic/quests';
import { grantFreezeToken, getFreezeTokens } from '../logic/srs';
import { ACCENTS, getAccent, setAccent } from '../logic/theme';
import { isWord } from '../logic/wordClassifier';
import { LessonPage } from './LessonPage';

const deckTitle = (d) =>
  d?.title?.['ar-SA'] || d?.title?.['en-US'] || (typeof d?.title === 'string' ? d.title : '') || 'بدون عنوان';

const levelLabelOf = (level) => (LEVELS.find((l) => l.id === level) || {}).label || 'محتوى إضافي';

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
  const [grammarUnit, setGrammarUnit] = useState(null);
  const [showFullPath, setShowFullPath] = useState(false);
  const [accentId, setAccentId] = useState(() => getAccent());
  const [showQuests, setShowQuests] = useState(false);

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

  /* 	ick is a deliberate refresh trigger for the storage-backed reads */
  const pathState = useMemo(() => {
    void tick;
    return readPath();
  }, [tick]);
  const units = useMemo(() => {
    void tick;
    return buildUnits(decks);
  }, [decks, tick]);
  const step = useMemo(() => nextStep(units, pathState), [units, pathState]);
  const quests = useMemo(() => {
    void tick;
    void xp;
    return buildQuests();
  }, [tick, xp]);

  /* reward: completing all three quests banks one streak-freeze token (max 2) */
  useEffect(() => {
    if (!quests.allDone) return;
    const day = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem('repite_freeze_granted') === day) return;
      localStorage.setItem('repite_freeze_granted', day);
    } catch {
      return;
    }
    grantFreezeToken();
    toast.show('أكملت مهام اليوم — حصلت على تجميد للسلسلة 🧊', 'success');
  }, [quests.allDone, toast]);
  const openLesson = useCallback((unit, lessonIndex) => setSession({ unit, lessonIndex }), []);

  const openNext = useCallback(() => {
    const fresh = readPath();
    const freshUnits = buildUnits(decks);
    const next = nextStep(freshUnits, fresh);
    if (next && next.kind !== 'reviewAll') setSession({ unit: next.unit, lessonIndex: next.lessonIndex });
    else setSession(null);
  }, [decks]);

  /* ---------- the guided "today" view ---------- */
  const currentUnit = step?.unit || null;
  const currentProgress = currentUnit ? unitProgress(currentUnit, pathState) : null;
  const stepKind =
    !step ? 'done' : step.lessonIndex === 'test' ? 'test' : step.lessonIndex === 'checkpoint' ? 'checkpoint' : 'lesson';
  const stepNum = step && typeof step.lessonIndex === 'number' ? step.lessonIndex : null;
  const lessonDef = currentUnit && stepNum !== null ? currentUnit.lessons?.[stepNum] : null;

  const stepTitle = !step
    ? 'أضفت كل شيء'
    : stepKind === 'test'
      ? 'اختبار الوحدة'
      : stepKind === 'checkpoint'
        ? 'المراجعة التراكمية'
        : lessonDef?.title || `الدرس ${stepNum + 1}`;

  const stepHint = !step
    ? 'يمكنك مراجعة أي وحدة من المسار الكامل'
    : stepKind === 'test'
      ? `${currentUnit.cards.length} عنصرًا من الوحدة — النجاح 70%`
      : stepKind === 'checkpoint'
        ? 'مراجعة مختلطة لكل ما تعلّمته'
        : lessonDef?.kind === 'dialogue'
          ? `محادثة قصيرة · ${lessonDef.size || 6} ردود للاختيار`
          : `${
              (currentUnit?.index ?? 0) < 5 ? 6 : 8
            } عناصر جديدة · 3–5 دقائق`;

  const questsDone = quests.quests.filter((q) => q.done).length;

  /* resume only when there is real progress AND it is not the lesson the hero
     already offers (otherwise two buttons compete for the same action) */
  const inProgress = pathState.inProgress;
  const resumeUnit = inProgress ? units.find((u) => u.id === inProgress.unitId) || null : null;
  const resumeCursor = Number(inProgress?.cursor) || 0;
  const isSameStep =
    !step ||
    (resumeUnit && step.unit && resumeUnit.id === step.unit.id && inProgress.lessonIndex === step.lessonIndex);
  const showResumeBanner = Boolean(resumeUnit && resumeCursor > 0 && !isSameStep);
  const canResume =
    inProgress &&
    step &&
    inProgress.unitId === step.unit?.id &&
    inProgress.lessonIndex === step.lessonIndex &&
    resumeCursor > 0 &&
    (!inProgress.total || resumeCursor < Number(inProgress.total));

  /* ---- "where do I start / what comes after" ---- */
  const currentStarted =
    step && typeof step.lessonIndex === 'number' ? isLessonStarted(step.unit.id, step.lessonIndex, pathState) : false;

  const lessonWord = stepNum === 0 ? 'الأول' : String(Number(stepNum) + 1);
  const ctaLabel = canResume
    ? `أكمل الدرس ${lessonWord} · التمرين ${resumeCursor + 1}`
    : !step
      ? 'أضف كلمة لتبدأ'
      : stepKind === 'test'
        ? 'اختبر الوحدة'
        : stepKind === 'checkpoint'
          ? 'ابدأ المراجعة'
          : currentStarted
            ? `أكمل الدرس ${lessonWord}`
            : `ابدأ الدرس ${lessonWord}`;

  const totalLessons = currentUnit?.lessons?.length || 0;
  const positionLabel = !step
    ? ''
    : stepKind === 'test'
      ? `اختبار الوحدة · ${currentUnit?.cards?.length || 0} عنصرًا`
      : stepKind === 'checkpoint'
        ? 'مراجعة كل ما تعلّمته'
        : `الدرس ${Number(stepNum) + 1} من ${totalLessons}`;

  /* the remaining steps after the current one, in order */
  const roadmap = useMemo(() => {
    if (!step || !currentUnit) return [];
    const list = [];
    if (stepKind === 'lesson') {
      (currentUnit.lessons || [])
        .filter((l) => l.index > Number(stepNum))
        .forEach((l) => list.push(l.title || `الدرس ${l.index + 1}`));
      list.push('اختبار الوحدة');
      if (needsCheckpoint(currentUnit.index)) list.push('مراجعة تراكمية');
    } else if (stepKind === 'test') {
      if (needsCheckpoint(currentUnit.index)) list.push('مراجعة تراكمية');
    }
    const nextUnit = units[currentUnit.index + 1];
    if (nextUnit) list.push(`الوحدة التالية: ${nextUnit.planTitle || nextUnit.title}`);
    return list.slice(0, 3);
  }, [step, currentUnit, stepKind, stepNum, units]);

  if (session) {
    return (
      <LessonPage
        key={`${session.unit.id}:${session.lessonIndex}`}
        unit={session.unit}
        lessonIndex={session.lessonIndex}
        units={units}
        onExit={() => setSession(null)}
        onNext={openNext}
      />
    );
  }

  return (
    <div className="rc-screen">
      <TopBar title={`المستوى ${xp.level}`} sub={`${xp.into} من ${xp.need} XP · المجموع ${xp.total}`} />

      <div className="rc-wrap" style={{ paddingTop: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '2px 4px 8px', minWidth: 0 }}>
          <div className="rc-eyebrow" style={{ margin: 0, flex: 1, minWidth: 0 }}>
            {canResume
              ? 'تابع من حيث توقفت'
              : currentStarted
                ? 'أكمل درسك'
                : showResumeBanner
                  ? 'لديك درس غير مكتمل — أو ابدأ من هنا'
                  : metrics.reviewsToday > 0 || metrics.totalCards > 0
                    ? 'الخطوة التالية'
                    : 'ابدأ من هنا'}
          </div>
          {/* one-tap colour switcher (same value as الإعدادات → لون التطبيق) */}
          <div style={{ display: 'flex', gap: 6 }} aria-label="لون التطبيق">
            {ACCENTS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-label={`اللون ${opt.label}`}
                onClick={() => {
                  setAccent(opt.id);
                  setAccentId(opt.id);
                  toast.show(`اللون: ${opt.label}`);
                }}
                style={{
                  /* 40px tap target around a 22px visual dot (mobile guidance) */
                  width: 40,
                  height: 40,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'transparent',
                  border: 0,
                  padding: 0,
                  cursor: 'pointer',
                }}
              >
                <span
                  aria-hidden
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: accentId === opt.id ? '2px solid var(--ink-2)' : '2px solid transparent',
                    background: opt.dot,
                    boxShadow: accentId === opt.id ? '0 0 0 3px var(--ring, rgba(0,0,0,.06))' : 'none',
                  }}
                />
              </button>
            ))}
          </div>
        </div>
        {/* ---------- resume banner: an interrupted lesson is never lost ---------- */}
        {showResumeBanner && (
          <button
            type="button"
            className="rc-card"
            onClick={() => openLesson(resumeUnit, inProgress.lessonIndex)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 10,
              cursor: 'pointer',
              fontFamily: 'inherit',
              color: 'inherit',
              textAlign: 'right',
              background: 'var(--surface-2)',
              borderColor: 'var(--line)',
            }}
          >
            <div className="rc-row__icon" style={{ background: 'var(--surface)', color: 'var(--ink-2)' }}>
              <Play size={15} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title" style={{ fontSize: '0.86rem' }}>
                درس غير مكتمل
              </div>
              <div className="rc-row__sub">
                {resumeUnit.planTitle || resumeUnit.title} · التمرين {resumeCursor + 1}
                {inProgress.total ? ` من ${inProgress.total}` : ''}
              </div>
            </div>
            <ChevronLeft size={17} style={{ color: 'var(--ink-3)' }} />
          </button>
        )}

        {/* ---------- ONE thing to do ---------- */}
        <section className="rc-hero rc-slide-up">
          {currentUnit && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 8, position: 'relative', zIndex: 1, flexWrap: 'wrap' }}>
              <span style={{ background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.68rem', fontWeight: 800 }}>
                {levelLabelOf(currentUnit.level)}
              </span>
              <span style={{ background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.68rem', fontWeight: 800 }}>
                الوحدة {currentUnit.index + 1}
              </span>
              {currentProgress && (
                <span style={{ background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 99, fontSize: '0.68rem', fontWeight: 800 }}>
                  {currentProgress.done}/{currentProgress.total} دروس
                </span>
              )}
            </div>
          )}

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.3 }}>
              {stepTitle}
            </div>
            {positionLabel && (
              <div style={{ fontSize: '0.76rem', fontWeight: 700, opacity: 0.85, marginTop: 3 }}>
                {positionLabel}
              </div>
            )}
            <div style={{ fontSize: '0.86rem', opacity: 0.9, marginTop: 4 }}>
              {stepHint}
            </div>
            {currentUnit?.objective && (
              <div style={{ fontSize: '0.8rem', opacity: 0.85, marginTop: 8, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                <Target size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{currentUnit.objective}</span>
              </div>
            )}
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
            {ctaLabel}
            <ChevronLeft size={17} />
          </button>
        </section>

        {/* ---------- passive status (not choices) ---------- */}
        {(metrics.totalCards > 0 || metrics.reviewsToday > 0) && (
        <div className="rc-card" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flexShrink: 0 }}>
              <ProgressRing value={metrics.reviewsToday} max={metrics.goal} size={54} thickness={6} color="var(--brand)" track="var(--surface-3)">
                <div style={{ fontSize: '0.8rem', fontWeight: 800 }} className="rc-num">
                  {metrics.reviewsToday}
                </div>
              </ProgressRing>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>هدف اليوم</div>
              <div className="rc-sub" style={{ fontSize: '0.74rem' }}>
                {metrics.reviewsToday >= metrics.goal ? 'أتممت هدفك اليوم 🎉' : `${metrics.goal - metrics.reviewsToday} مراجعة متبقية`}
              </div>
            </div>
          </div>
          {/* the three counters get their own wrapping row so a 3-digit XP
              never squeezes the label on a 360px screen */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="rc-chip" title="سلسلة الأيام">
              <Flame size={13} /> {metrics.streak}
            </span>
            <span className="rc-chip rc-chip--brand" title="XP اليوم">
              <Sparkles size={13} /> {xp.todayXP}
            </span>
            <span className="rc-chip" title="تجميد السلسلة">
              🧊 {getFreezeTokens()}
            </span>
          </div>
        </div>
        )}

        {/* ---------- "what comes after" — explicit numbered map ---------- */}
        {currentUnit && roadmap.length > 0 && (
          <div className="rc-card" style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span className="rc-eyebrow" style={{ margin: 0 }}>
                ماذا بعد هذا الدرس؟
              </span>
              {currentUnit.grammar && (
                <button
                  type="button"
                  className="rc-btn rc-btn--ghost rc-btn--sm"
                  style={{ marginInlineStart: 'auto' }}
                  onClick={() => setGrammarUnit(currentUnit)}
                >
                  <Lightbulb size={14} /> القاعدة
                </button>
              )}
            </div>

            <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {roadmap.map((item, i) => (
                <li key={`${item}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: 'var(--surface-2)',
                      color: 'var(--ink-3)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-2)' }}>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* ---------- quests, collapsed by default ---------- */}
        <button
          type="button"
          onClick={() => setShowQuests((v) => !v)}
          style={{
            width: '100%',
            marginTop: 10,
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r-md)',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            fontFamily: 'inherit',
            color: 'inherit',
          }}
        >
          <Trophy size={16} style={{ color: 'var(--amber)' }} />
          <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>مهام اليوم</span>
          <span className="rc-chip" style={{ marginInlineStart: 'auto' }}>
            {questsDone}/3
          </span>
          <ChevronDown size={16} style={{ transform: showQuests ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>

        {showQuests && (
          <div className="rc-stack rc-gap-8" style={{ marginTop: 8 }}>
            {quests.quests.map((q) => (
              <div key={q.id} className="rc-card" style={{ padding: 12 }}>
                <div className="rc-row-between" style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>{q.label}</span>
                  <span className="rc-num" style={{ fontSize: '0.76rem', fontWeight: 800, color: q.done ? 'var(--brand)' : 'var(--ink-3)' }}>
                    {q.current}/{q.target}
                  </span>
                </div>
                <div className="rc-progress" style={{ height: 6 }}>
                  <div className="rc-progress__bar" style={{ width: `${q.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ---------- the whole path, collapsed ---------- */}
        <button
          type="button"
          onClick={() => setShowFullPath((v) => !v)}
          className="rc-btn rc-btn--ghost rc-btn--block"
          style={{ marginTop: 14 }}
        >
          <BookOpen size={16} />
          {showFullPath ? 'إخفاء المسار' : `المسار الكامل (${units.length} وحدة)`}
          <ChevronDown size={16} style={{ transform: showFullPath ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>

        {showFullPath && (
          <div className="rc-stack rc-gap-12" style={{ marginTop: 12 }}>
            {units.map((unit, idx) => {
              const prog = unitProgress(unit, pathState);
              const unlocked = isUnitUnlocked(units, unit.index, pathState);
              const prev = units[idx - 1];
              const showLevelHeader = !prev || prev.level !== unit.level;
              const isCurrent = currentUnit?.id === unit.id;
              return (
                <React.Fragment key={unit.id}>
                  {showLevelHeader && (
                    <div className="rc-eyebrow" style={{ margin: '10px 4px 0' }}>
                      {levelLabelOf(unit.level)}
                    </div>
                  )}
                  <div
                    className="rc-card"
                    style={{
                      opacity: unlocked ? 1 : 0.6,
                      borderColor: isCurrent ? 'var(--brand)' : 'var(--line)',
                      boxShadow: isCurrent ? '0 0 0 3px var(--brand-ring)' : 'var(--shadow-1)',
                    }}
                  >
                    <div className="rc-row-between" style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div className="rc-deck__emoji" style={{ width: 36, height: 36, fontSize: 17 }}>
                          {unit.emoji}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="rc-deck__title" style={{ fontSize: '0.92rem' }}>
                            {unit.planTitle || unit.title}
                          </div>
                          <div className="rc-deck__meta">
                            {prog.done}/{prog.total} دروس
                          </div>
                        </div>
                      </div>
                      {prog.checkpointPassed ? (
                        <span className="rc-chip rc-chip--brand">
                          <Check size={12} /> مكتملة
                        </span>
                      ) : isCurrent ? (
                        <span className="rc-chip rc-chip--blue">الحالية</span>
                      ) : !unlocked ? (
                        <span className="rc-chip">
                          <Lock size={12} />
                        </span>
                      ) : (
                        <span className="rc-chip rc-chip--blue">{prog.pct}%</span>
                      )}
                    </div>

                    {unit.isPlan && unit.lessons?.some((l) => l.title) && (
                      <div className="rc-sub" style={{ marginBottom: 8, fontSize: '0.76rem' }}>
                        {unit.lessons.filter((l) => l.title).map((l) => l.title).join(' · ')}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                      {unit.lessons.map((lesson) => {
                        const rec = pathState.units[unit.id]?.lessons?.[lesson.index];
                        const lessonUnlocked = isLessonUnlocked(unit, lesson.index, units, pathState);
                        const isNextLesson = step && step.unit?.id === unit.id && step.lessonIndex === lesson.index;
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
                              width: 46,
                              height: 46,
                              borderRadius: '50%',
                              border: isNextLesson ? '2px solid var(--brand)' : '1px solid var(--line)',
                              background: done ? 'var(--brand)' : lessonUnlocked ? 'var(--surface)' : 'var(--surface-2)',
                              color: done ? '#fff' : lessonUnlocked ? 'var(--ink)' : 'var(--ink-3)',
                              display: 'grid',
                              placeItems: 'center',
                              cursor: lessonUnlocked ? 'pointer' : 'not-allowed',
                              fontWeight: 800,
                              boxShadow: isNextLesson ? '0 0 0 4px var(--brand-ring)' : 'none',
                            }}
                            aria-label={`الدرس ${lesson.index + 1}`}
                          >
                            {done ? <Check size={18} /> : !lessonUnlocked ? <Lock size={14} /> : lesson.index + 1}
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
                          width: 46,
                          height: 46,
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
                        <Trophy size={16} />
                      </button>

                      {unit.isPlan && needsCheckpoint(unit.index) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!prog.testPassed) {
                              toast.show('اجتز اختبار الوحدة أولًا', 'error');
                              return;
                            }
                            openLesson(unit, 'checkpoint');
                          }}
                          style={{
                            width: 46,
                            height: 46,
                            borderRadius: '50%',
                            border: '1px solid var(--purple)',
                            background: prog.checkpointPassed ? 'var(--purple)' : 'var(--purple-soft)',
                            color: prog.checkpointPassed ? '#fff' : 'var(--purple-ink)',
                            display: 'grid',
                            placeItems: 'center',
                            cursor: prog.testPassed ? 'pointer' : 'not-allowed',
                            opacity: prog.testPassed ? 1 : 0.55,
                          }}
                          aria-label="المراجعة التراكمية"
                        >
                          <ShieldCheck size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}

        <div style={{ height: 14 }} />
      </div>

      {/* ---------- grammar micro-lesson ---------- */}
      <Sheet
        open={!!grammarUnit}
        onClose={() => setGrammarUnit(null)}
        title={grammarUnit?.grammar?.title || ''}
        desc={grammarUnit?.planTitle || grammarUnit?.title}
      >
        {grammarUnit?.objective && (
          <div className="rc-card rc-card--tint" style={{ marginBottom: 12 }}>
            <div className="rc-eyebrow" style={{ marginBottom: 4 }}>
              بنهاية هذه الوحدة
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{grammarUnit.objective}</div>
          </div>
        )}

        <div className="rc-stack rc-gap-8" style={{ marginBottom: 12 }}>
          {(grammarUnit?.grammar?.rules || []).map((rule, i) => (
            <div key={i} className="rc-card" style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span className="rc-chip rc-chip--blue" style={{ minWidth: 26, justifyContent: 'center' }}>
                {i + 1}
              </span>
              <span style={{ fontSize: '0.88rem', fontWeight: 600, lineHeight: 1.6 }} dir="auto">
                {rule}
              </span>
            </div>
          ))}
        </div>

        {(grammarUnit?.grammar?.examples || []).map((ex, i) => (
          <div key={i} className="rc-card rc-card--tint" style={{ marginBottom: 8 }}>
            <div className="rc-es" style={{ fontWeight: 700, fontSize: '1rem' }}>
              {ex.es}
            </div>
            <div className="rc-sub" style={{ marginTop: 2 }}>
              {ex.ar}
            </div>
          </div>
        ))}

        <button type="button" className="rc-btn rc-btn--primary rc-btn--block" style={{ marginTop: 8 }} onClick={() => setGrammarUnit(null)}>
          فهمت، لنبدأ
        </button>
      </Sheet>
    </div>
  );
};















