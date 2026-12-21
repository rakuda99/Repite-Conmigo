import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Volume2, Check, RotateCcw, RotateCw, ChevronLeft, ChevronRight, Flame, Star, Sparkles, BookOpen, Plus, Play } from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { useToast } from '../ui/Toast';
import { PronounceButton } from '../ui/PronounceButton';
import { DialogueRunner } from '../ui/DialogueRunner';
import { playTTS } from '../logic/speech';
import { getDynamicExamples } from '../logic/sentenceGenerator';
import { examplesFor } from '../logic/exampleGenerator';
import { storyForLesson } from '../logic/miniStory';
import { emojiFor } from '../data/wordEmoji';
import Mascot from '../ui/Mascot';
import MatchBoard from '../ui/MatchBoard';
import ReviewVideo from '../ui/ReviewVideo';
import VideoStudySession from '../ui/VideoStudySession';
import { reviewByClip, reviewFor } from '../data/reviews';
import { lessonVideoFor, getVideoAfterLesson } from '../logic/videoStudy';
import { saveWordToDeck, saveSentenceToDeck } from '../logic/storage';

/* test-only: ?auto=1 restores the old auto-advance for the automated suites */
const AUTO_ADVANCE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('auto');
import { rate, readSrs } from '../logic/srs';
import { buildLesson, buildTest, buildCheckpoint,
  buildReview, isCorrect, qualityFor, similarityFor, TYPES } from '../logic/lesson';
import { awardXP, starsFor, XP, noteExercise, comboBonus } from '../logic/xp';
import { recordLesson, recordTest, recordCheckpoint, saveInProgress, clearInProgress, readPath, needsCheckpoint, markLessonStarted } from '../logic/path';

const shuffleWords = (words) => {
  const a = [...words];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const LessonPage = ({ unit, lessonIndex, units = [], onExit, onNext }) => {
  const toast = useToast();
  const isTest = lessonIndex === 'test';
  const isCheckpoint = lessonIndex === 'checkpoint';
  const lessonDesc = typeof lessonIndex === 'number' ? unit?.lessons?.[lessonIndex] : null;
  const isDialogue = lessonDesc?.kind === 'dialogue';
  const srs = useMemo(() => readSrs(), []);

  /* The exercise list must be built ONCE per session. It used to recompute
     whenever `units`/`srs` changed identity — and answering an exercise mutates
     the SRS and fires events, so the lesson was rebuilt mid-answer and the
     screen jumped to a different exercise (the correction seemed to vanish).
     The cache key is the session only. */
  const builtKey = `${unit?.id || 'none'}:${lessonIndex}:${isTest ? 't' : ''}${isCheckpoint ? 'c' : ''}${isDialogue ? 'd' : ''}`;
  const builtRef = useRef({ key: null, value: null });
  const built = useMemo(() => {
    if (builtRef.current.key === builtKey && builtRef.current.value) return builtRef.current.value;

    let value;
    if (!unit) value = { exercises: [], seed: 0 };
    else if (isDialogue) value = { exercises: [], seed: 0 };
    else if (isCheckpoint) value = buildCheckpoint(units, unit.index, srs, 12);
    else if (isTest) value = buildTest(unit, srs, unit.test?.size || 12);
    else {
      /* lesson size scales: 6/8 for the first lessons, 8/10 default, 8/12 advanced */
      const unitCards = unit.cards || [];
      const srsCards = srs.cards || {};
      const strong = unitCards.filter((c) => (srsCards[c.key]?.b || 0) >= 3).length;
      const advanced = unitCards.length > 0 && strong / unitCards.length >= 0.6;
      const early = (unit.index ?? 0) < 5;
      const opts = early
        ? { items: 6, exercises: 8 }
        : advanced
          ? { items: 8, exercises: 12 }
          : { items: 8, exercises: 10 };
      value = buildLesson(unit, lessonIndex, srs, opts.exercises, opts);
    }

    builtRef.current = { key: builtKey, value };
    return value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [builtKey]);

  /* declared before any derived value that reads them (avoids a TDZ crash) */
  const [missed, setMissed] = useState([]);
  const [review, setReview] = useState(null);
  const [showReviewVideo, setShowReviewVideo] = useState(false);

  const exercises = review?.exercises?.length ? review.exercises : built.exercises;
  const lessonVideo = unit?.lessons?.[lessonIndex]?.video;
  const reviewClip = (lessonVideo ? reviewByClip(lessonVideo) : null) || reviewFor(unit?.id, lessonIndex);
  const linkedVideo = review ? null : lessonVideoFor(unit?.id, lessonIndex);
  const [showLessonVideo, setShowLessonVideo] = useState(false);
  const afterMode = getVideoAfterLesson();
  const autoVideoOpened = useRef(false);

  const sessionLabel = review
    ? 'مراجعة الأخطاء'
    : isCheckpoint
      ? 'مراجعة تراكمية'
      : isTest
        ? 'اختبار الوحدة'
        : `الدرس ${Number(lessonIndex) + 1}`;

  const [cursor, setCursor] = useState(0);
  const [phase, setPhase] = useState('intro'); // intro | learn | run | result

  /* the linked video lesson can open by itself after the result (setting: auto) */
  useEffect(() => {
    if (phase === 'result' && linkedVideo && afterMode === 'auto' && !autoVideoOpened.current) {
      autoVideoOpened.current = true;
      setShowLessonVideo(true);
    }
  }, [phase, linkedVideo, afterMode]);
  const [learnIdx, setLearnIdx] = useState(0);
  const [showLearnExamples, setShowLearnExamples] = useState(false);
  const [learnExamples, setLearnExamples] = useState([]);
  const [learnExIdx, setLearnExIdx] = useState(0);
  const [learnExLoading, setLearnExLoading] = useState(false);
  const [story, setStory] = useState(null);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [savedWords, setSavedWords] = useState({});
  const [dialogueScore, setDialogueScore] = useState(null);
  const [picked, setPicked] = useState(null);
  const [verdict, setVerdict] = useState(null); // correct | wrong
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [answerChips, setAnswerChips] = useState([]);
  const [typed, setTyped] = useState('');
  /* words missed in this session → a short drill of just those, different types */
  const pendingNextRef = useRef(null);
  const timerRef = useRef(null);

  /* opening a lesson marks it as started → the home CTA switches to «أكمل» */
  useEffect(() => {
    if (!unit || isTest || isCheckpoint || isDialogue) return;
    markLessonStarted(unit.id, lessonIndex);
  }, [unit, lessonIndex, isTest, isCheckpoint, isDialogue]);

  /* the teaching card plays its own word as soon as it appears */
  const learnItem =
    phase === 'learn' && built.items?.length
      ? built.items[Math.min(learnIdx, built.items.length - 1)]
      : null;
  useEffect(() => {
    if (learnItem?.es) playTTS(learnItem.es, 'es-ES');
  }, [learnItem]);

  /* examples for the teaching card: stored bank first, then one generated
     example (cached forever) so the button is never empty */
  useEffect(() => {
    let cancelled = false;
    if (!showLearnExamples || !learnItem?.es) return undefined;
    setLearnExLoading(true);
    setLearnExamples([]);
    setLearnExIdx(0);

    (async () => {
      try {
        const bank = await getDynamicExamples(learnItem.es, {});
        const list = Array.isArray(bank) ? bank.filter((e) => e && e.es) : [];
        if (cancelled) return;
        if (list.length) {
          setLearnExamples(list);
          return;
        }
        const generated = await examplesFor(learnItem.es, learnItem.ar);
        if (!cancelled && generated?.length) setLearnExamples(generated);
      } catch {
        /* keep the empty state */
      } finally {
        if (!cancelled) setLearnExLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [showLearnExamples, learnItem?.es, learnItem?.ar]);
  /* resume an interrupted lesson exactly where the learner stopped */
  const resumedRef = useRef(false);
  useEffect(() => {
    if (resumedRef.current || isDialogue) return;
    resumedRef.current = true;
    const saved = readPath().inProgress;
    if (
      saved &&
      saved.unitId === unit?.id &&
      saved.lessonIndex === lessonIndex &&
      typeof saved.cursor === 'number' &&
      saved.cursor > 0 &&
      saved.cursor < exercises.length
    ) {
      setCursor(saved.cursor);
      setPhase('run');
      toast.show(`استكملنا من التمرين ${saved.cursor + 1}`);
    } else if (saved && saved.unitId === unit?.id && saved.lessonIndex === lessonIndex) {
      /* a finished or stale pointer must never become a dead "resume" button */
      clearInProgress();
    }
  }, [unit, lessonIndex, exercises.length, isDialogue, toast]);

  /* persist the resume pointer only while actually solving, so an intro or a
     finished result never looks like an interrupted lesson */
  useEffect(() => {
    if (!unit) return;
    if (phase !== 'run') return;
    saveInProgress({ unitId: unit.id, lessonIndex, cursor, at: Date.now(), total: exercises.length });
  }, [unit, lessonIndex, cursor, exercises.length, phase]);

  /* moving to another word must not keep the previous word's examples open */
  useEffect(() => {
    setShowLearnExamples(false);
    setLearnExIdx(0);
    setLearnExamples([]);
  }, [learnIdx]);
  const current = exercises[cursor];
  const total = exercises.length;
  const progress = total ? Math.round((cursor / total) * 100) : 0;


  useEffect(() => () => clearTimeout(timerRef.current), []);

  /* focused surface: hide the tab bar while solving a lesson */
  useEffect(() => {
    document.body.classList.add('rc-studying');
    return () => document.body.classList.remove('rc-studying');
  }, []);

  /* auto-play only while solving a listening exercise — never during the
     teaching step, where audio used to fire before the word was shown */
  useEffect(() => {
    if (phase === 'run' && current?.type === TYPES.LISTEN) playTTS(current.es, 'es-ES');
  }, [current, phase]);

  const finish = useCallback(
    (finalCorrect) => {
      setPhase('result');
      clearInProgress();
      /* a mistake drill is practice only: no lesson record and no completion XP */
      if (review) return;
      const accuracy = total ? Math.round((finalCorrect / total) * 100) : 0;
      const stars = starsFor(accuracy);
      const perfect = finalCorrect === total;

      const bonus =
        (isCheckpoint ? XP.checkpoint : isTest ? XP.unitTest : XP.lessonDone) +
        (perfect ? XP.perfect : 0) +
        (isTest || isCheckpoint ? 0 : XP.firstTime);

      const gained = awardXP(bonus, { combo: bestCombo });
      setXpEarned((prev) => prev + gained);

      if (isCheckpoint) recordCheckpoint(unit.id, { accuracy });
      else if (isTest) recordTest(unit.id, { accuracy });
      else recordLesson(unit.id, lessonIndex, { accuracy, xp: xpEarned + bonus, stars });
    },
    [total, bestCombo, xpEarned, isTest, isCheckpoint, unit, lessonIndex, review]
  );

  const submit = useCallback(
    (value, opts = {}) => {
      if (!current || verdict) return;
      const correct = isCorrect(current, value);
      const almost = Boolean(opts.almost);
      setPicked(value);
      setVerdict(correct ? 'correct' : almost ? 'almost' : 'wrong');
      if (!correct && !almost) {
        setMissed((prev) =>
          prev.some((m) => m.key === current.key) ? prev : [...prev, { key: current.key, type: current.type }]
        );
      }

      const quality = qualityFor(current, correct, almost);
      rate(current.es, quality, { es: current.es, ar: current.ar, deckId: unit?.deckIds?.[0] });
      noteExercise(correct);

      const countsAsCorrect = correct || (almost && current.type === TYPES.TYPING);
      const base = correct ? XP.correct : almost ? 5 : XP.wrong;
      const nextCombo = correct ? combo + 1 : 0;
      const bonus = correct ? comboBonus(nextCombo) : 0;
      const gained = awardXP(base + bonus, { combo: nextCombo });
      setXpEarned((v) => v + gained);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      const finalCorrect = correctCount + (countsAsCorrect ? 1 : 0);
      setCorrectCount(finalCorrect);

      /* every exercise holds its correction until the learner taps «متابعة».
         `?auto=1` is a test-only escape hatch used by the automated suites. */
      pendingNextRef.current = finalCorrect;
      if (AUTO_ADVANCE) {
        timerRef.current = setTimeout(() => {
          setVerdict(null);
          setPicked(null);
          setAnswerChips([]);
          setTyped('');
          if (cursor + 1 >= total) finish(finalCorrect);
          else setCursor(cursor + 1);
        }, 60);
      }
    },
    [current, verdict, unit, combo, correctCount, cursor, total, finish]
  );

  /* matching round: one exercise covers four pairs */
  const handleMatchDone = useCallback(
    (correct, totalPairs) => {
      if (verdict) return;
      const perfect = correct >= totalPairs;
      setVerdict(perfect ? 'correct' : correct >= totalPairs - 1 ? 'almost' : 'wrong');
      if (!perfect) {
        setMissed((prev) =>
          prev.some((m) => m.key === current?.key) ? prev : [...prev, { key: current?.key, type: TYPES.MATCH }]
        );
      }
      noteExercise(perfect);
      const gained = awardXP(perfect ? XP.correct : XP.wrong, { combo: 0 });
      setXpEarned((v) => v + gained);
      const finalCorrect = correctCount + (perfect ? 1 : 0);
      setCorrectCount(finalCorrect);
      pendingNextRef.current = finalCorrect;
    },
    [verdict, correctCount, current]
  );

  /* word-order exercise */
  const orderWords = useMemo(
    () =>
      current?.type === TYPES.ORDER
        ? shuffleWords(current.es.split(/\s+/))
        : current?.type === TYPES.AR_ORDER
          ? shuffleWords(current.options || [])
          : [],
    [current]
  );

  const addChip = (word, idx) => {
    if (verdict) return;
    setAnswerChips((prev) => [...prev, { word, idx }]);
  };
  const removeChip = (pos) => {
    if (verdict) return;
    setAnswerChips((prev) => prev.filter((_, i) => i !== pos));
  };

  /* ---------------- retry (must stay above every early return) ---------------- */
  const retrySame = useCallback(() => {
    clearInProgress();
    setCursor(0);
    setCorrectCount(0);
    setXpEarned(0);
    setCombo(0);
    setBestCombo(0);
    setVerdict(null);
    setPicked(null);
    setTyped('');
    setAnswerChips([]);
    setLearnIdx(0);
    setShowLearnExamples(false);
    setLearnExamples([]);
    setLearnExIdx(0);
    setStory(null);
    setStoryError('');
    setSavedWords({});
    setDialogueScore(null);
    pendingNextRef.current = null;
    setPhase('intro');
  }, []);

  if (!total && !isDialogue) {
    return (
      <div className="rc-screen">
        <TopBar title="درس" onBack={onExit} />
        <div className="rc-wrap" style={{ paddingTop: 40 }}>
          <div className="rc-empty">
            <div className="rc-empty__title">لا توجد بطاقات كافية لهذا الدرس</div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={onExit}>
              رجوع
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- intro (narrative start) ---------------- */
  if (phase === 'intro') {
    const lessonDef = typeof lessonIndex === 'number' ? unit?.lessons?.[lessonIndex] : null;
    const items = lessonDef?.items || [];
    return (
      <div className="rc-screen">
        <TopBar title={unit?.title || ''} sub={sessionLabel} onBack={onExit} />
        <div className="rc-wrap" style={{ paddingTop: 14 }}>
          <div className="rc-card rc-slide-up" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
              <Mascot mood="idle" size={92} />
            </div>
            <span className="rc-chip rc-chip--brand" style={{ marginBottom: 12 }}>
              {isCheckpoint ? 'مراجعة تراكمية' : isTest ? 'اختبار' : 'درس جديد'}
            </span>

            <div className="rc-h1" style={{ marginBottom: 6 }}>
              {isCheckpoint || isTest ? (isCheckpoint ? 'مراجعة كل ما تعلّمته' : 'اختبار الوحدة') : lessonDef?.title || sessionLabel}
            </div>

            {unit?.objective && (
              <div className="rc-sub" style={{ marginBottom: 14, lineHeight: 1.7 }}>
                {unit.objective}
              </div>
            )}

            <div className="rc-card rc-card--tint" style={{ padding: 14, marginBottom: 14 }}>
              <div className="rc-row-between" style={{ marginBottom: 8 }}>
                <span className="rc-sub" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                  {isDialogue ? 'عدد الردود' : isCheckpoint || isTest ? 'عدد الأسئلة' : 'عدد العناصر'}
                </span>
                <span style={{ fontWeight: 800 }} className="rc-num">
                  {isDialogue ? lessonDef?.size || 0 : isCheckpoint || isTest ? total : items.length}
                </span>
              </div>
              <div className="rc-row-between">
                <span className="rc-sub" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                  المدة المتوقعة
                </span>
                <span style={{ fontWeight: 800 }}>{isCheckpoint || isTest ? '6–8' : '3–5'} دقائق</span>
              </div>
            </div>

            {!isTest && !isCheckpoint && items.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                {/* no word list here: the vocabulary is revealed inside the lesson,
                    not before it (a spoiler makes the first exercise trivial) */}
                <div className="rc-card rc-card--tint" style={{ padding: 12 }}>
                  <div className="rc-sub" style={{ fontSize: '0.8rem', lineHeight: 1.7 }}>
                    ستتعلّم {items.length} كلمة جديدة خطوة بخطوة: نعرضها أولًا ثم تختبر نفسك فيها.
                  </div>
                </div>
              </div>
            )}

            {(isTest || isCheckpoint) && (
              <div className="rc-card rc-card--tint" style={{ padding: 12, marginBottom: 14 }}>
                <div className="rc-sub" style={{ fontSize: '0.8rem' }}>
                  تحتاج {isCheckpoint ? '70%' : '70%'} للنجاح. المحاولة مجانية وغير محدودة.
                </div>
              </div>
            )}

            <button
              type="button"
              className="rc-btn rc-btn--primary rc-btn--lg rc-btn--block"
              onClick={() => {
                if (isDialogue || isTest || isCheckpoint) setPhase('run');
                else if (items.length) setPhase('learn');
                else setPhase('run');
              }}
            >
              {isDialogue ? 'ابدأ المحادثة' : isTest ? 'ابدأ الاختبار' : isCheckpoint ? 'ابدأ المراجعة' : 'تعلّم الكلمات'}
              <ChevronLeft size={18} />
            </button>
            {!isTest && !isCheckpoint && !isDialogue && (
              <button type="button" className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block" style={{ marginTop: 6 }} onClick={() => setPhase('run')}>
                تخطّي التعليم وابدأ التمارين
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- learn (the actual teaching step) ---------------- */
  if (phase === 'learn') {
    const lessonDef = typeof lessonIndex === 'number' ? unit?.lessons?.[lessonIndex] : null;
    const items = built.items?.length ? built.items : lessonDef?.items || [];
    const item = items[Math.min(learnIdx, items.length - 1)];

    /* no teaching material: move on through an effect, never during render */
    if (!item) {
      return (
        <div className="rc-screen">
          <TopBar title={unit?.title || ''} sub={sessionLabel} onBack={onExit} />
          <div className="rc-wrap" style={{ paddingTop: 40 }}>
            <div className="rc-empty">
              <div className="rc-empty__title">لا توجد كلمات للتعليم في هذا الدرس</div>
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => setPhase('run')}>
                ابدأ التمارين
              </button>
            </div>
          </div>
        </div>
      );
    }

    const isLast = learnIdx >= items.length - 1;


    return (
      <div className="rc-screen">
        <TopBar
          title={lessonDef?.title || unit?.title || ''}
          sub={`تعلّم ${learnIdx + 1} من ${items.length}`}
          onBack={() => setPhase('intro')}
          action={
            <button type="button" className="rc-btn rc-btn--plain rc-btn--sm" onClick={() => setPhase('run')}>
              تخطّي
            </button>
          }
        />

        <div className="rc-wrap" style={{ paddingTop: 10 }}>
          <div className="rc-progress" style={{ height: 5, marginBottom: 16 }}>
            <div className="rc-progress__bar" style={{ width: `${((learnIdx + 1) / items.length) * 100}%` }} />
          </div>

          <div className="rc-card rc-slide-up" key={item.es} style={{ padding: '22px 18px', textAlign: 'center' }}>
            <span className="rc-chip rc-chip--brand" style={{ marginBottom: 10 }}>
              كلمة جديدة
            </span>

            <div
              role="img"
              aria-hidden
              style={{ fontSize: 58, lineHeight: 1.1, marginBottom: 6, userSelect: 'none' }}
            >
              {emojiFor(item.es, unit?.id, lessonDesc?.title)}
            </div>

            <div className="rc-es" style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.3 }}>
              {item.es}
            </div>

            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--ink-2)', marginTop: 8 }}>
              {item.ar}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="rc-btn rc-btn--ghost rc-btn--sm"
                onClick={() => playTTS(item.es, 'es-ES')}
              >
                <Volume2 size={16} /> استمع
              </button>
              <button
                type="button"
                className="rc-btn rc-btn--ghost rc-btn--sm"
                onClick={() => playTTS(item.es, 'es-ES', null, 0.65)}
              >
                0.65x بطيء
              </button>
              <button
                type="button"
                className={`rc-btn rc-btn--sm ${showLearnExamples ? 'rc-btn--soft' : 'rc-btn--ghost'}`}
                onClick={() => setShowLearnExamples((v) => !v)}
              >
                <Sparkles size={16} /> أمثلة
              </button>
            </div>

            {showLearnExamples && (
              <div
                className="rc-card rc-card--tint"
                style={{ marginTop: 12, textAlign: 'right', width: '100%' }}
              >
                {learnExLoading ? (
                  <div className="rc-sub" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                    جاري جلب مثال…
                  </div>
                ) : learnExamples.length === 0 ? (
                  <div className="rc-sub" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                    لا يوجد مثال محفوظ لهذه الكلمة بعد.
                  </div>
                ) : (
                  <>
                    <div className="rc-es" style={{ fontSize: '1.02rem', fontWeight: 700, lineHeight: 1.55 }} dir="ltr">
                      {learnExamples[learnExIdx % learnExamples.length].es}
                    </div>
                    {learnExamples[learnExIdx % learnExamples.length].ar && (
                      <div className="rc-sub" style={{ marginTop: 4 }}>
                        {learnExamples[learnExIdx % learnExamples.length].ar}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="rc-btn rc-btn--ghost rc-btn--sm"
                        onClick={() => playTTS(learnExamples[learnExIdx % learnExamples.length].es, 'es-ES')}
                      >
                        <Volume2 size={14} /> استمع
                      </button>
                      <PronounceButton
                        text={learnExamples[learnExIdx % learnExamples.length].es}
                        label="تدرّب على النطق"
                        compact
                      />
                      <button
                        type="button"
                        className="rc-btn rc-btn--ghost rc-btn--sm"
                        onClick={() => {
                          const ex = learnExamples[learnExIdx % learnExamples.length];
                          saveSentenceToDeck('جمل للمراجعة', ex.es, ex.ar);
                          toast.show('أُضيفت إلى «جمل للمراجعة» في تبويب الجمل', 'success');
                        }}
                      >
                        <Plus size={14} /> أضف للمراجعة
                      </button>
                      {learnExamples.length > 1 && (
                        <button
                          type="button"
                          className="rc-btn rc-btn--ghost rc-btn--sm"
                          onClick={() => setLearnExIdx((i) => (i + 1) % learnExamples.length)}
                        >
                          <RotateCw size={14} /> مثال آخر ({learnExamples.length})
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            <div style={{ marginTop: 16, borderTop: '1px dashed var(--line)', paddingTop: 14, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <PronounceButton text={item.es} label="تدرّب على النطق" compact />
              <button
                type="button"
                className={`rc-btn rc-btn--sm ${savedWords[item.es] ? 'rc-btn--soft' : 'rc-btn--ghost'}`}
                onClick={() => {
                  if (savedWords[item.es]) return;
                  saveWordToDeck('كلمات للحفظ', item.es, item.ar);
                  setSavedWords((prev) => ({ ...prev, [item.es]: true }));
                  toast.show('أُضيفت إلى «كلمات للحفظ» في تبويب الكلمات', 'success');
                }}
              >
                {savedWords[item.es] ? (
                  <>
                    <Check size={15} /> في «كلمات للحفظ»
                  </>
                ) : (
                  <>
                    <Plus size={15} /> احفظ الكلمة
                  </>
                )}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button
              type="button"
              className="rc-btn rc-btn--ghost"
              style={{ flex: 1 }}
              disabled={learnIdx === 0}
              onClick={() => setLearnIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronRight size={16} /> السابق
            </button>
            <button
              type="button"
              className="rc-btn rc-btn--primary"
              style={{ flex: 2 }}
              onClick={() => {
                if (isLast) setPhase('run');
                else setLearnIdx((i) => i + 1);
              }}
            >
              {isLast ? 'ابدأ التمارين' : 'التالي'}
              <ChevronLeft size={16} />
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <button type="button" className="rc-btn rc-btn--plain rc-btn--sm" onClick={() => setPhase('run')}>
              انتقل مباشرة إلى التمارين
            </button>
          </div>
        </div>
      </div>
    );
  }



  /* ---------------- dialogue lesson ---------------- */
  if (isDialogue && phase === 'run') {
    return (
      <div className="rc-screen">
        <TopBar title={lessonDesc?.title || 'محادثة'} sub={unit?.title || ''} onBack={onExit} />
        <div className="rc-wrap" style={{ paddingTop: 12 }}>
          <DialogueRunner
            dialogue={unit?.dialogue}
            onExit={onExit}
            onDone={({ correct, total: qTotal }) => {
              const acc = qTotal ? Math.round((correct / qTotal) * 100) : 0;
              setDialogueScore({ correct, total: qTotal });
              const bonus = XP.lessonDone + (acc >= 100 ? XP.perfect : 0) + XP.firstTime;
              const gained = awardXP(bonus, { combo: 0 });
              setXpEarned((v) => v + gained);
              recordLesson(unit.id, lessonIndex, { accuracy: acc, xp: gained + acc, stars: starsFor(acc) });
              setPhase('result');
            }}
          />
        </div>
      </div>
    );
  }

  /* ---------------- result ---------------- */
  if (phase === 'result') {
    const nextUp = isCheckpoint
      ? 'الوحدة التالية'
      : isTest
        ? needsCheckpoint(unit?.index ?? 0)
          ? 'المراجعة التراكمية'
          : 'الوحدة التالية'
        : Number(lessonIndex) + 1 < (unit?.lessons?.length || 0)
          ? `الدرس ${Number(lessonIndex) + 2}`
          : 'اختبار الوحدة';
    const rTotal = dialogueScore?.total || total;
    const rCorrect = dialogueScore ? dialogueScore.correct : correctCount;
    const accuracy = rTotal ? Math.round((rCorrect / rTotal) * 100) : 0;
    const passMark = isTest || isCheckpoint ? 70 : 60;
    const passedLesson = accuracy >= passMark;

    const stars = starsFor(accuracy);
    return (
      <div className="rc-screen">
        {showLessonVideo && linkedVideo && (
          <VideoStudySession video={linkedVideo} onClose={() => setShowLessonVideo(false)} />
        )}
        {showReviewVideo && reviewClip && (
          <ReviewVideo
            review={reviewClip}
            onClose={() => setShowReviewVideo(false)}
            onNext={passedLesson && onNext ? onNext : undefined}
          />
        )}
        <TopBar title={isCheckpoint ? 'مراجعة تراكمية' : isTest ? 'اختبار الوحدة' : 'نتيجة الدرس'} onBack={onExit} />
        <div className="rc-wrap" style={{ paddingTop: 10, textAlign: 'center' }}>
          <div className="rc-card rc-slide-up" style={{ padding: 16 }}>
            {/* stars + Pico share one compact row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <div style={{ display: 'flex', gap: 2 }}>
                {[0, 1, 2].map((i) => (
                  <Star
                    key={i}
                    size={22}
                    fill={i < stars ? 'var(--amber)' : 'transparent'}
                    color={i < stars ? 'var(--amber)' : 'var(--line-2)'}
                  />
                ))}
              </div>
              <Mascot
                mood={accuracy >= 100 ? 'party' : accuracy >= 80 ? 'happy' : passedLesson ? 'idle' : 'sad'}
                size={accuracy >= 100 ? 76 : 64}
              />
            </div>

            <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: 2 }}>
              {accuracy >= 100 ? 'ممتاز! 🎉' : accuracy >= 80 ? 'أحسنت!' : passedLesson ? 'جيد، واصل' : 'يحتاج مراجعة'}
            </div>
            <div className="rc-sub" style={{ fontSize: '0.76rem', marginBottom: 10 }}>
              {sessionLabel} · {unit?.title}
            </div>

            {/* four stats in a single row — no scrolling */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 8 }}>
              {[
                { v: `${rCorrect}/${rTotal}`, l: 'صحيحة' },
                { v: `${accuracy}%`, l: 'الدقة' },
                { v: `+${xpEarned}`, l: 'XP' },
                { v: `${bestCombo}`, l: 'تتابع' },
              ].map((s) => (
                <div
                  key={s.l}
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 'var(--r-sm)',
                    padding: '8px 4px',
                  }}
                >
                  <div className="rc-num" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                    {s.v}
                  </div>
                  <div className="rc-sub" style={{ fontSize: '0.66rem', fontWeight: 700 }}>
                    {s.l}
                  </div>
                </div>
              ))}
            </div>

            <div className="rc-sub" style={{ fontSize: '0.74rem', marginBottom: 10 }}>
              {rCorrect === rTotal
                ? 'أجبت على كل الأسئلة بشكل صحيح 🎯'
                : `أخطأت في ${rTotal - rCorrect} ${rTotal - rCorrect === 1 ? 'سؤال' : 'أسئلة'} — ستعود في المراجعة`}
              {!passedLesson ? ` · تحتاج ${passMark}% للاجتياز` : ''}
            </div>

            {!story && (
              <button
                type="button"
                className="rc-btn rc-btn--ghost rc-btn--sm"
                style={{ marginBottom: 8 }}
                disabled={storyLoading}
                onClick={async () => {
                  setStoryLoading(true);
                  setStoryError('');
                  try {
                    const lessonItems =
                      typeof lessonIndex === 'number' ? unit?.lessons?.[lessonIndex]?.items : null;
                    const items =
                      built.items?.length
                        ? built.items
                        : lessonItems?.length
                          ? lessonItems
                          : (unit?.cards || []).slice(0, 6);
                    const s = await storyForLesson(unit?.id, lessonIndex, items);
                    if (s) setStory(s);
                    else setStoryError('تعذّر تجهيز القصة الآن — تحقق من الاتصال.');
                  } catch {
                    setStoryError('تعذّر تجهيز القصة الآن — تحقق من الاتصال.');
                  } finally {
                    setStoryLoading(false);
                  }
                }}
              >
                <BookOpen size={14} /> {storyLoading ? 'جاري تجهيز القصة…' : 'قصة قصيرة بكلمات الدرس'}
              </button>
            )}
            {storyError && !story && (
              <div className="rc-sub" style={{ marginBottom: 8, fontSize: '0.72rem', color: 'var(--red-ink)' }}>
                {storyError}
              </div>
            )}

            {/* visual review: a 30–45 s local clip that re-hears this lesson's
                words in a real dialogue and teases the next lesson */}
            {reviewClip && !review && (
              <button
                type="button"
                data-review-video-btn="true"
                className="rc-btn rc-btn--ghost rc-btn--block"
                style={{ marginBottom: 8 }}
                onClick={() => setShowReviewVideo(true)}
              >
                <Play size={15} /> مراجعة مرئية · {reviewClip.video_config.duration_sec}ث
              </button>
            )}

            {/* linked video lesson: the matching clip from دروس الفيديو */}
            {linkedVideo && afterMode !== 'off' && !review && (
              <button
                type="button"
                data-lesson-video-btn="true"
                className="rc-btn rc-btn--soft rc-btn--block"
                style={{ marginBottom: 8 }}
                onClick={() => setShowLessonVideo(true)}
              >
                <Play size={15} /> فيديو الدرس · {linkedVideo.title_ar}
              </button>
            )}

            {/* a short drill over exactly the words just missed, using different
                exercise types so the learner has to retrieve them another way */}
            {missed.length > 0 && !review && (
              <button
                type="button"
                data-review-mistakes="true"
                className="rc-btn rc-btn--soft rc-btn--block"
                style={{ marginBottom: 8 }}
                onClick={() => {
                  const drill = buildReview(unit, missed, srs, 6);
                  if (!drill.exercises.length) {
                    toast.show('لا توجد كلمات كافية للمراجعة');
                    return;
                  }
                  setReview(drill);
                  setMissed([]);
                  setCursor(0);
                  setCorrectCount(0);
                  setBestCombo(0);
                  setCombo(0);
                  setVerdict(null);
                  setPicked(null);
                  setAnswerChips([]);
                  setTyped('');
                  setPhase('run');
                }}
              >
                <RotateCcw size={15} /> راجع الكلمات التي أخطأت فيها ({missed.length})
              </button>
            )}

            <div className="rc-sub" style={{ fontSize: '0.76rem', marginBottom: 6 }}>
              {passedLesson ? `التالي: ${nextUp}` : `لن يُفتح ${nextUp} قبل الاجتياز`}
            </div>

            <button
              type="button"
              className="rc-btn rc-btn--primary rc-btn--block"
              onClick={() => {
                if (passedLesson) {
                  if (onNext) onNext();
                  else onExit();
                } else {
                  retrySame();
                }
              }}
            >
              {passedLesson ? `متابعة إلى ${nextUp}` : 'أعد هذا الدرس (نفس الكلمات)'}
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              className="rc-btn rc-btn--ghost rc-btn--block"
              style={{ marginTop: 8 }}
              onClick={onExit}
            >
              {passedLesson ? 'العودة إلى المسار' : 'الخروج إلى الرئيسية'}
            </button>
          </div>

          {/* the story, when opened, lives below the card */}
          {story && (
            <div className="rc-card rc-card--tint" style={{ marginTop: 10, textAlign: 'right' }}>
              <div className="rc-eyebrow" style={{ margin: '0 0 8px' }}>
                {story.title || 'قصة قصيرة'}
              </div>
              {story.lines.map((line, i) => (
                <div key={`${line.es}-${i}`} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="rc-btn rc-btn--ghost rc-btn--sm"
                      aria-label="استمع للسطر"
                      onClick={() => playTTS(line.es, 'es-ES')}
                    >
                      <Volume2 size={14} />
                    </button>
                    <span className="rc-es" dir="ltr" style={{ fontWeight: 700, lineHeight: 1.5 }}>
                      {line.es}
                    </span>
                  </div>
                  {line.ar && (
                    <div className="rc-sub" style={{ marginInlineStart: 42, fontSize: '0.78rem' }}>
                      {line.ar}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, marginInlineStart: 42, marginTop: 4, flexWrap: 'wrap' }}>
                    <PronounceButton text={line.es} label="تدرّب على النطق" compact />
                    <button
                      type="button"
                      className="rc-btn rc-btn--ghost rc-btn--sm"
                      onClick={() => {
                        saveSentenceToDeck('جمل للمراجعة', line.es, line.ar);
                        toast.show('أُضيفت إلى «جمل للمراجعة» في تبويب الجمل', 'success');
                      }}
                    >
                      <Plus size={14} /> أضف للمراجعة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------- runner ---------------- */
  return (
      <div className="rc-screen" style={{ display: 'flex', flexDirection: 'column', height: '100dvh', paddingBottom: 0 }}>
      <TopBar
        title={sessionLabel}
        sub={`${cursor + 1} من ${total}`}
        onBack={onExit}
        action={
          combo >= 3 ? (
            <span className="rc-chip rc-chip--amber">
              <Flame size={14} /> {combo}
            </span>
          ) : null
        }
      />

        <div className="rc-wrap" style={{ paddingTop: 8, flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div className="rc-progress" style={{ height: 7, marginBottom: 16 }}>
          <div className="rc-progress__bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="rc-card" style={{ minHeight: 250, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="rc-chip" style={{ alignSelf: 'center' }}>
            {current.type === TYPES.LISTEN
              ? 'استمع واختر المعنى'
              : current.type === TYPES.CLOZE
                ? 'أكمل الفراغ'
                : current.type === TYPES.MATCH
                  ? 'اختر الزوج المطابق'
                  : current.type === TYPES.IMAGE
                    ? 'أي صورة تطابق الكلمة؟'
                    : current.type === TYPES.MC_AR_ES
                      ? 'اختر بالإسبانية'
                  : current.type === TYPES.ORDER
                    ? 'رتّب الجملة'
                    : current.type === TYPES.AR_ORDER
                      ? 'رتّب الترجمة العربية'
                      : current.type === TYPES.TYPING
                        ? 'اكتب بالإسبانية'
                        : 'اختر المعنى بالعربية'}
          </span>

          {/* Pico reacts to the answer, in the card, Duolingo-style */}
          <div className="rc-pico-row" key={verdict || 'idle'}>
            <span className={verdict ? 'rc-pico-pop' : ''}>
              <Mascot
                mood={
                  verdict === 'correct'
                    ? 'happy'
                    : verdict === 'almost'
                      ? 'think'
                      : verdict === 'wrong'
                        ? 'sad'
                        : 'idle'
                }
                size={48}
              />
            </span>
            <div
              className={
                verdict === 'correct'
                  ? 'rc-bubble rc-bubble--good'
                  : verdict === 'almost'
                    ? 'rc-bubble rc-bubble--almost'
                    : verdict === 'wrong'
                      ? 'rc-bubble rc-bubble--bad'
                      : 'rc-bubble'
              }
            >
              {verdict === 'correct'
                ? 'أحسنت! 🎉'
                : verdict === 'almost'
                  ? current.type === TYPES.MATCH
                    ? 'جيد — مع خطأ بسيط في المطابقة'
                    : 'قريب جدًا — انتبه لحرف واحد'
                  : verdict === 'wrong'
                    ? current.type === TYPES.MATCH
                      ? 'أكملت المطابقة — راجع الأزواج الصعبة'
                      : 'لا بأس — راجع الإجابة'
                    : 'فكّر قليلًا ثم اختر 👇'}
            </div>
          </div>

          {current.type === TYPES.MATCH ? (
            <MatchBoard
              key={current.id}
              pairs={current.pairs}
              onDone={(correct, totalPairs) => handleMatchDone(correct, totalPairs)}
            />
          ) : current.type === TYPES.LISTEN ? (
            <button
              type="button"
              onClick={() => playTTS(current.es, 'es-ES')}
              aria-label="إعادة الاستماع"
              style={{
                width: 92,
                height: 92,
                margin: '10px auto',
                borderRadius: '50%',
                border: 0,
                background: 'var(--brand)',
                color: 'var(--on-brand)',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 10px 26px var(--brand-ring)',
                cursor: 'pointer',
              }}
            >
              <Volume2 size={38} />
            </button>
          ) : (
            <div
              className={current.type === TYPES.MC_AR_ES || current.type === TYPES.TYPING || current.type === TYPES.ORDER ? '' : 'rc-es'}
              style={{
                fontSize: '1.7rem',
                fontWeight: 800,
                textAlign: 'center',
                lineHeight: 1.4,
                direction: current.type === TYPES.MC_AR_ES || current.type === TYPES.TYPING || current.type === TYPES.ORDER ? 'rtl' : 'ltr',
              }}
            >
              {current.prompt}
            </div>
          )}

          {current.type === TYPES.TYPING && (
            <div role="img" aria-hidden style={{ fontSize: 46, textAlign: 'center', lineHeight: 1.1, marginBottom: 2 }}>
              {emojiFor(current.es, unit?.id, lessonDesc?.title)}
            </div>
          )}

          {current.type === TYPES.ORDER || current.type === TYPES.AR_ORDER ? (
            <>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: 6, minHeight: 54, padding: 8, border: '1px dashed var(--line-2)', borderRadius: 12 }}
                dir={current.type === TYPES.AR_ORDER ? 'rtl' : 'ltr'}
              >
                {answerChips.length === 0 && (
                  <span className="rc-sub" style={{ margin: 'auto' }}>
                    اضغط الكلمات بالترتيب
                  </span>
                )}
                {answerChips.map((c, i) => (
                  <button
                    key={`${c.word}-${i}`}
                    type="button"
                    className={`rc-word-chip${current.type === TYPES.AR_ORDER ? ' rc-word-chip--ar' : ''}`}
                    onClick={() => removeChip(i)}
                    style={current.type === TYPES.AR_ORDER ? undefined : { fontFamily: 'var(--font-es)' }}
                  >
                    {c.word}
                  </button>
                ))}
              </div>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}
                dir={current.type === TYPES.AR_ORDER ? 'rtl' : 'ltr'}
              >
                {orderWords.map((w, i) => {
                  const used = answerChips.filter((c) => c.idx === i).length;
                  return (
                    <button
                      key={`${w}-${i}`}
                      type="button"
                      className={`rc-word-chip${current.type === TYPES.AR_ORDER ? ' rc-word-chip--ar' : ''}`}
                      disabled={used >= 1}
                      onClick={() => addChip(w, i)}
                      style={{
                        opacity: used >= 1 ? 0.35 : 1,
                        fontFamily: current.type === TYPES.AR_ORDER ? 'var(--font-ar)' : 'var(--font-es)',
                        minHeight: 40,
                      }}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
              {!verdict && (
                <button
                  type="button"
                  className="rc-btn rc-btn--primary rc-btn--block"
                  style={{ marginTop: 'auto' }}
                  /* the Arabic bank carries distractors, so the learner never has to
                     place every chip: at least one is enough to submit */
                  disabled={
                    current.type === TYPES.AR_ORDER
                      ? answerChips.length === 0
                      : answerChips.length !== orderWords.length
                  }
                  onClick={() => submit(answerChips.map((c) => c.word).join(' '))}
                >
                  تحقق
                </button>
              )}
            </>
          ) : current.type === TYPES.TYPING ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              <div className="rc-sub" style={{ textAlign: 'center', fontSize: '0.8rem' }}>
                اكتب الترجمة بالإسبانية
              </div>
              <input
                className="rc-input rc-es"
                dir="ltr"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && typed.trim() && !verdict) {
                    const sim = similarityFor(current, typed);
                    submit(typed, { almost: sim >= 70 && sim < 85 });
                  }
                }}
                placeholder="escribe en español…"
                disabled={Boolean(verdict)}
                autoComplete="off"
                autoCapitalize="none"
                style={
                  verdict
                    ? {
                        background:
                          verdict === 'correct'
                            ? 'var(--brand-soft)'
                            : verdict === 'almost'
                              ? 'var(--amber-soft)'
                              : 'var(--red-soft)',
                        borderColor: 'transparent',
                      }
                    : undefined
                }
              />
              {!verdict && (
                <div className="rc-sub" style={{ textAlign: 'center', fontSize: '0.76rem' }}>
                  {`تلميح: يبدأ بـ «${String(current.es).trim()[0]}» · ${String(current.es).replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑüÜ ]/g, '').trim().split(/\s+/).length} كلمة`}
                </div>
              )}
              {verdict === 'almost' && (
                <div className="rc-sub" style={{ color: 'var(--amber-ink)', fontWeight: 700, fontSize: '0.8rem' }}>
                  قريب جدًا — انتبه للحروف والإملاء
                </div>
              )}
              {!verdict && (
                <button
                  type="button"
                  className="rc-btn rc-btn--primary rc-btn--block"
                  disabled={!typed.trim()}
                  onClick={() => {
                    const sim = similarityFor(current, typed);
                    submit(typed, { almost: sim >= 70 && sim < 85 });
                  }}
                >
                  تحقق
                </button>
              )}
            </div>
          ) : current.type === TYPES.MATCH ? null : (
            <div
              className={current.type === TYPES.IMAGE ? '' : 'rc-stack rc-gap-10'}
              style={
                current.type === TYPES.IMAGE
                  ? { marginTop: 4, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }
                  : { marginTop: 4 }
              }
            >
              {current.options.map((opt) => {
                const isAnswer = opt === current.answer;
                const isPicked = picked === opt;
                let style = {
                  justifyContent: current.type === TYPES.IMAGE ? 'center' : 'space-between',
                  minHeight: 54,
                };
                if (verdict) {
                  if (isAnswer) style = { ...style, background: 'var(--brand-soft)', color: 'var(--brand-ink)', borderColor: 'transparent' };
                  else if (isPicked) style = { ...style, background: 'var(--red-soft)', color: 'var(--red-ink)', borderColor: 'transparent' };
                  else style = { ...style, opacity: 0.55 };
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className="rc-btn rc-btn--ghost rc-btn--block"
                    style={style}
                    disabled={Boolean(verdict)}
                    onClick={() => submit(opt)}
                  >
                    {current.type === TYPES.IMAGE ? (
                      String(opt).includes('/img/words/') ? (
                        <img
                          src={opt}
                          alt={current.es}
                          loading="lazy"
                          width={240}
                          height={160}
                          style={{ width: '100%', height: 76, objectFit: 'cover', borderRadius: 10, display: 'block' }}
                        />
                      ) : (
                        <span role="img" aria-label={opt} style={{ fontSize: 34, lineHeight: 1.2 }}>
                          {opt}
                        </span>
                      )
                    ) : (
                      <span className={current.type === TYPES.MC_AR_ES ? 'rc-es' : undefined}>{opt}</span>
                    )}
                    {verdict && isAnswer && <Check size={18} />}
                    {verdict && isPicked && !isAnswer && <X size={18} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!verdict && (
          <div className="rc-fill">
            <div className="rc-sub" style={{ fontSize: '0.8rem', textAlign: 'center', maxWidth: 290 }}>
              {current.type === TYPES.LISTEN
                ? 'استمع جيدًا ثم اختر المعنى — يمكنك إعادة الاستماع كما تشاء.'
                : current.type === TYPES.MATCH
                  ? 'اختر كل كلمة إسبانية وما يقابلها بالعربية.'
                  : current.type === TYPES.AR_ORDER
                    ? 'رتّب الكلمات العربية لتكوين الترجمة الصحيحة (تجاهل الكلمات الزائدة).'
                    : current.type === TYPES.IMAGE
                      ? 'اختر الصورة التي تعبّر عن الكلمة الإسبانية.'
                      : current.type === TYPES.CLOZE
                        ? 'الكلمة الناقصة من الجملة نفسها — اقرأ ما حول الفراغ.'
                        : current.type === TYPES.ORDER
                          ? 'رتّب الكلمات لتكوّن جملة صحيحة بالترتيب.'
                          : current.type === TYPES.TYPING
                            ? 'اكتب بالإسبانية — الحروف الكبيرة والصغيرة لا تهم.'
                            : current.type === TYPES.MC_AR_ES
                              ? 'اختر الكلمة الإسبانية الصحيحة للمعنى الظاهر.'
                              : 'اختر المعنى العربي الصحيح للكلمة.'}
            </div>
            <div className="rc-dots" aria-hidden>
              {Array.from({ length: total }).map((_, i) => (
                <span
                  key={i}
                  className={`rc-dot ${i < cursor ? 'is-done' : ''} ${i === cursor ? 'is-now' : ''}`}
                />
              ))}
            </div>
          </div>
        )}
        {/* verdict banner: the correction must be unmissable and readable */}
        {verdict && (
          <div
            className="rc-card rc-slide-up"
            role="status"
            aria-live="polite"
            style={{
              marginTop: 12,
              padding: 14,
              borderColor: 'transparent',
              background:
                verdict === 'correct'
                  ? 'var(--brand-soft)'
                  : verdict === 'almost'
                    ? 'var(--amber-soft)'
                    : 'var(--red-soft)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 800,
                fontSize: '1rem',
                color:
                  verdict === 'correct'
                    ? 'var(--brand-ink)'
                    : verdict === 'almost'
                      ? 'var(--amber-ink)'
                      : 'var(--red-ink)',
              }}
            >
              {verdict === 'correct' ? <Check size={20} /> : <X size={20} />}
              {verdict === 'correct'
                ? 'إجابة صحيحة'
                : verdict === 'almost'
                  ? current.type === TYPES.MATCH
                    ? 'مطابقة جيدة — خطأ واحد'
                    : 'قريب جدًا — راجع الإملاء'
                  : current.type === TYPES.MATCH
                    ? 'المطابقة تحتاج مراجعة'
                    : 'إجابة غير صحيحة'}
            </div>
            {current.type === TYPES.MATCH ? (
              <div className="rc-sub" style={{ marginTop: 8, fontSize: '0.8rem' }}>
                ربطت الأزواج الأربعة — أحسنت.
              </div>
            ) : (
              <>
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                  <span className="rc-sub" style={{ fontSize: '0.78rem' }}>
                    الإجابة:
                  </span>
                  <span className="rc-es" dir="ltr" style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                    {current.es}
                  </span>
                </div>
                {current.ar && (
                  <div className="rc-sub" style={{ marginTop: 2 }}>
                    {current.ar}
                  </div>
                )}
              </>
            )}
            <div className="rc-sub" style={{ marginTop: 8, fontSize: '0.72rem', opacity: 0.9 }}>
              التصحيح يبقى معروضًا — لن ينتقل الدرس حتى تضغط «متابعة».
            </div>
          </div>
        )}

      </div>
        {/* sticky action bar: the primary action is always reachable without
            scrolling, even when the exercise card is tall */}
        <div className="rc-actionbar">
          {verdict && (
            <button
              type="button"
              className="rc-btn rc-btn--primary rc-btn--block rc-btn--lg"
              style={{ marginBottom: 8 }}
              onClick={() => {
                const finalCorrect = pendingNextRef.current ?? correctCount;
                pendingNextRef.current = null;
                setVerdict(null);
                setPicked(null);
                setAnswerChips([]);
                setTyped('');
                if (cursor + 1 >= total) finish(finalCorrect);
                else setCursor(cursor + 1);
              }}
            >
              متابعة <ChevronLeft size={18} />
            </button>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="rc-chip">
              <Sparkles size={13} /> +{xpEarned} XP
            </span>
            <button
              type="button"
              className="rc-btn rc-btn--plain rc-btn--sm"
              onClick={() => {
                /* keep inProgress: the home screen offers "أكمل الدرس" */
                onExit();
              }}
            >
              <RotateCcw size={15} /> إنهاء مؤقت
            </button>
          </div>
        </div>
    </div>
  );
};

















































