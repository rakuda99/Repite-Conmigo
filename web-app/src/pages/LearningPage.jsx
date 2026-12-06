import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Volume2,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Check,
  Edit2,
  Sparkles,
  RotateCw,
  RotateCcw,
  CornerUpLeft,
  FolderInput,
  Square,
  Search,
  Plus,
  MoreHorizontal,
  Undo2,
  Mic,
  X,
} from 'lucide-react';
import { playTTS, startSTT } from '../logic/speech';
import { evaluatePronunciation, getGroqApiKey } from '../logic/pronunciationEvaluator';
import { motion, AnimatePresence } from 'framer-motion';
import {
  updateItemInCustomDeck,
  deleteItemFromCustomDeck,
  moveItemToMix,
  hideItemTemporarily,
  saveWordToCustomWords,
  unhideAllTemporarilyHidden,
} from '../logic/storage';
import { getDynamicExamples, saveCustomExample } from '../logic/sentenceGenerator';
import { WordTranslationModal } from '../components/WordTranslationModal';
import { translateSpanishWord, cleanSpanishWord } from '../logic/wordTranslator';
import { rate, undoRate, addStudySeconds, srsKey, flushSrs } from '../logic/srs';
import { getPrefs, PREFS_EVENT } from '../logic/prefs';
import { awardXP, noteExercise, comboBonus, XP } from '../logic/xp';
import { Sheet } from '../ui/Sheet';
import { TopBar } from '../ui/TopBar';
import { RatingBar } from '../ui/RatingBar';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';

const getSpanishText = (item) => {
  if (!item) return '';
  return item.es || item.translation || item.sentence || item.infinitive || '';
};

const getArabicText = (item) => {
  if (!item) return '';
  let text =
    item.ar || item.meaning || item.translations?.ar || (item.text && item.text !== item.es ? item.text : '') || '';
  if (String(item.es || item.sentence || '').trim().toLowerCase() === 'tienen que escribir' && text.includes('راسلوني')) {
    text = 'عليهم أن يكتبوا';
    item.ar = text;
    item.translation = text;
  }
  return text;
};

export const LearningPage = ({ deck, onBack }) => {
  const toast = useToast();
  const confirm = useConfirm();

  const [localDeck, setLocalDeck] = useState(deck);
  const sentences = localDeck?.sentences || [];

  /* ---------------- session queue ---------------- */
  const [order, setOrder] = useState(() => (deck?.sentences || []).map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [answered, setAnswered] = useState(0);

  const [showAnswer, setShowAnswer] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [userAudioUrl, setUserAudioUrl] = useState(null);
  const [evalResult, setEvalResult] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingStreamRef = useRef(null);
  const transcriptRef = useRef('');

  const [modeState, setMode] = useState('es-ar');
  const [prefs, setPrefsState] = useState(() => getPrefs());
  useEffect(() => {
    const onChange = (e) => setPrefsState(e?.detail || getPrefs());
    window.addEventListener(PREFS_EVENT, onChange);
    return () => window.removeEventListener(PREFS_EVENT, onChange);
  }, []);
  /* 👁 hidden translation ⇒ Spanish is always the prompt */
  const mode = prefs.translationVisible ? modeState : 'es-ar';
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  const [showExamples, setShowExamples] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [dynamicExamples, setDynamicExamples] = useState([]);
  const [isExamplesLoading, setIsExamplesLoading] = useState(false);
  const [isOnlineSearch, setIsOnlineSearch] = useState(false);
  const [showCustomExampleForm, setShowCustomExampleForm] = useState(false);
  const [customExampleEs, setCustomExampleEs] = useState('');
  const [customExampleAr, setCustomExampleAr] = useState('');
  const [customExampleError, setCustomExampleError] = useState('');
  const examplesWordRef = useRef('');

  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedWordTranslation, setSelectedWordTranslation] = useState('');
  const [isWordTranslating, setIsWordTranslating] = useState(false);
  const [showWordModal, setShowWordModal] = useState(false);

  const [showMenu, setShowMenu] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [undoStack, setUndoStack] = useState([]);
  const comboRef = useRef(0);
  const sessionStartRef = useRef(Date.now());
  const [sessionStats, setSessionStats] = useState({ reviews: 0, ok: 0, newWords: 0 });

  const currentIndex = order[pos] ?? 0;
  const currentItem = sentences[currentIndex] || {};
  const total = sentences.length || 1;
  const remaining = Math.max(0, order.length - pos);
  const progressPct = Math.round((answered / Math.max(1, answered + remaining)) * 100);

  const isCustom = Boolean(
    localDeck?.isCustomDeck ||
      String(localDeck?.id).startsWith('custom_') ||
      localDeck?.isSrsSession ||
      !String(localDeck?.id).match(/^(deck_\d+|built_in)/)
  );

  const currentWordEs = currentItem?.es || currentItem?.translation || '';
  const currentWordAr = currentItem?.ar || currentItem?.text || '';
  const cardExample = currentItem?.exampleTranslations
    ? { es: currentItem.exampleTranslations.es, ar: currentItem.exampleTranslations.ar }
    : null;

  const spanishTextToPlay = getSpanishText(currentItem);
  const arabicText = getArabicText(currentItem);
  const title = localDeck?.title?.['ar-SA'] || (typeof localDeck?.title === 'string' ? localDeck.title : '') || 'بدون عنوان';

  const questionText = mode === 'ar-es' ? arabicText || spanishTextToPlay || 'لا يوجد نص' : spanishTextToPlay || arabicText || 'Sin texto';
  const answerText = mode === 'ar-es' ? spanishTextToPlay : arabicText;

  const autoplay = useMemo(() => {
    try {
      return localStorage.getItem('repite_autoplay_tts') !== '0';
    } catch (e) {
      return true;
    }
  }, []);

  /* ---------------- recording cleanup ---------------- */
  const cleanupRecording = useCallback(() => {
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    if (recordingStreamRef.current) {
      try {
        recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      recordingStreamRef.current = null;
    }
  }, []);

  useEffect(() => cleanupRecording, [cleanupRecording]);

  /* focused study surface: hide the tab bar */
  useEffect(() => {
    document.body.classList.add('rc-studying');
    return () => document.body.classList.remove('rc-studying');
  }, []);

  /* commit study time when leaving the session */
  useEffect(() => {
    const started = sessionStartRef.current;
    return () => {
      const seconds = Math.round((Date.now() - started) / 1000);
      if (answered > 0) {
        addStudySeconds(seconds);
        flushSrs();
      }
    };
  }, [answered]);

  const resetCardState = useCallback(() => {
    setShowAnswer(false);
    setTranscript('');
    setIsEditing(false);
    setUserAudioUrl(null);
    setEvalResult(null);
    setIsEvaluating(false);
    cleanupRecording();
  }, [cleanupRecording]);

  /* ---------------- speech ---------------- */
  const handlePlaySound = useCallback(
    (slow = false) => {
      if (!spanishTextToPlay) return;
      playTTS(spanishTextToPlay, 'es-ES', null, slow ? 0.55 : undefined);
    },
    [spanishTextToPlay]
  );

  useEffect(() => {
    if (!autoplay) return;
    if (!spanishTextToPlay) return;
    if (mode === 'ar-es') return; // never reveal the answer by audio
    playTTS(spanishTextToPlay, 'es-ES');
  }, [currentIndex, spanishTextToPlay, autoplay, mode]);

  const handleWordClick = useCallback(
    async (rawWord) => {
      const clean = cleanSpanishWord(rawWord);
      if (!clean) return;
      setSelectedWord(clean);
      setSelectedWordTranslation('');
      setIsWordTranslating(true);
      setShowWordModal(true);
      playTTS(clean, 'es-ES', null, 0.9);
      try {
        const trans = await translateSpanishWord(clean);
        setSelectedWordTranslation(trans);
      } catch (e) {
        setSelectedWordTranslation('ترجمة غير متوفرة');
      } finally {
        setIsWordTranslating(false);
      }
    },
    []
  );

  const renderClickableSpanishText = useCallback(
    (text) => {
      if (!text) return null;
      const words = text.split(/\s+/).filter(Boolean);
      return (
        <span
          dir="ltr"
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: '4px 5px',
            justifyContent: 'center',
            alignItems: 'center',
            unicodeBidi: 'isolate',
          }}
        >
          {words.map((w, idx) => (
            <button
              key={`${w}-${idx}`}
              type="button"
              className="rc-word-chip"
              onClick={(e) => {
                e.stopPropagation();
                handleWordClick(w);
              }}
              title="اضغط لترجمة الكلمة وحفظها"
            >
              {w}
            </button>
          ))}
        </span>
      );
    },
    [handleWordClick]
  );

  const handleSaveWordForReview = useCallback(
    (wordToSave = selectedWord, translationToSave = selectedWordTranslation) => {
      if (!wordToSave) return;
      saveWordToCustomWords(wordToSave, translationToSave);
      setShowWordModal(false);
      toast.show(`تم حفظ «${wordToSave}» في كلماتي ⭐`, 'success');
    },
    [selectedWord, selectedWordTranslation, toast]
  );

  /* ---------------- rating / navigation ---------------- */
  const advance = useCallback(
    (nextOrder) => {
      if (pos + 1 >= nextOrder.length) {
        setShowSummary(true);
        flushSrs();
      } else {
        setPos(pos + 1);
      }
      resetCardState();
    },
    [pos, resetCardState]
  );

  const handleRate = useCallback(
    (quality) => {
      const key = srsKey(currentWordEs);
      if (!key) {
        advance(order);
        return;
      }
      const res = rate(key, quality, { es: currentWordEs, ar: arabicText, deckId: localDeck?.id });
      if (!res) {
        advance(order);
        return;
      }

      /* XP + quest counters also move from the classic study screen */
      const correct = quality >= 2;
      comboRef.current = correct ? comboRef.current + 1 : 0;
      noteExercise(correct);
      awardXP((correct ? XP.correct : XP.wrong) + (correct ? comboBonus(comboRef.current) : 0), {
        combo: comboRef.current,
      });
      setUndoStack((s) => [...s.slice(-19), { key, pos, order, snapshot: res }]);
      setAnswered((a) => a + 1);
      setSessionStats((s) => ({
        reviews: s.reviews + 1,
        ok: s.ok + (quality >= 2 ? 1 : 0),
        newWords: s.newWords,
      }));

      if (quality === 0) {
        const nextOrder = [...order, currentIndex];
        setOrder(nextOrder);
        if (pos + 1 >= nextOrder.length) {
          setShowAnswer(false);
          resetCardState();
        } else {
          setPos(pos + 1);
          resetCardState();
        }
      } else {
        advance(order);
      }
    },
    [currentWordEs, arabicText, localDeck, advance, order, pos, currentIndex, resetCardState]
  );

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const last = undoStack[undoStack.length - 1];
    undoRate(last.snapshot);
    setUndoStack((s) => s.slice(0, -1));
    setOrder(last.order);
    setPos(last.pos);
    setAnswered((a) => Math.max(0, a - 1));
    setSessionStats((s) => ({ ...s, reviews: Math.max(0, s.reviews - 1) }));
    setShowSummary(false);
    resetCardState();
    toast.show('تم التراجع عن آخر تقييم');
  }, [undoStack, resetCardState, toast]);

  const handleNext = useCallback(() => {
    if (pos < order.length - 1) {
      setPos(pos + 1);
      resetCardState();
    } else {
      setShowSummary(true);
      flushSrs();
    }
  }, [pos, order.length, resetCardState]);

  const handlePrev = useCallback(() => {
    if (pos > 0) {
      setPos(pos - 1);
      resetCardState();
    }
  }, [pos, resetCardState]);

  /* keyboard shortcuts */
  useEffect(() => {
    const onKey = (e) => {
      if (showMenu || showSummary || showWordModal) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setShowAnswer((v) => !v);
      } else if ('1234'.includes(e.key) && showAnswer) {
        handleRate(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAnswer, handleRate, showMenu, showSummary, showWordModal]);

  /* ---------------- card maintenance ---------------- */
  const dropCurrentCard = useCallback(
    (nextSentences) => {
      setLocalDeck({ ...localDeck, sentences: nextSentences });
      const nextOrder = order
        .filter((i) => i !== currentIndex)
        .map((i) => (i > currentIndex ? i - 1 : i));
      setOrder(nextOrder);
      setPos((p) => Math.min(p, Math.max(0, nextOrder.length - 1)));
      resetCardState();
      if (nextOrder.length === 0) onBack();
    },
    [localDeck, order, currentIndex, resetCardState, onBack]
  );

  const handleDeleteCard = useCallback(async () => {
    const ok = await confirm({
      title: 'حذف البطاقة',
      body: 'سيتم حذف هذه البطاقة نهائياً من المجموعة. لا يمكن التراجع.',
      danger: true,
      confirmLabel: 'حذف نهائي',
    });
    if (!ok) return;
    const cardEs = (currentItem?.es || currentItem?.text || currentItem?.translation || '').trim().toLowerCase();
    deleteItemFromCustomDeck(localDeck.id, currentItem, currentIndex, localDeck);
    const nextSentences = sentences.filter((s, idx) => {
      if (idx === currentIndex) return false;
      const sEs = (s.es || s.text || s.translation || '').trim().toLowerCase();
      return !(cardEs && sEs === cardEs);
    });
    dropCurrentCard(nextSentences);
    toast.show('تم حذف البطاقة', 'success');
  }, [confirm, currentItem, localDeck, sentences, currentIndex, dropCurrentCard, toast]);

  const handleMoveToMix = useCallback(() => {
    const res = moveItemToMix(localDeck.id, currentItem, currentIndex);
    if (res.success) {
      const nextSentences = [...sentences];
      nextSentences.splice(currentIndex, 1);
      dropCurrentCard(nextSentences);
      toast.show(res.isDuplicate ? 'تم النقل إلى mix (بدون تكرار) 🔀' : 'تم النقل إلى مجموعة mix 🔀', 'success');
    }
  }, [localDeck, currentItem, currentIndex, sentences, dropCurrentCard, toast]);

  const handleHideTemporarily = useCallback(() => {
    hideItemTemporarily(currentItem);
    const nextSentences = [...sentences];
    nextSentences.splice(currentIndex, 1);
    dropCurrentCard(nextSentences);
    toast.show('تم إخفاء الكلمة مؤقتاً 💤', 'success');
  }, [currentItem, sentences, currentIndex, dropCurrentCard, toast]);

  const handleRestoreHidden = useCallback(() => {
    const count = unhideAllTemporarilyHidden();
    toast.show(count > 0 ? `تمت استعادة ${count} كلمة مخفية 🔄` : 'لا توجد كلمات مخفية', count > 0 ? 'success' : 'info');
  }, [toast]);

  const handleSaveEdit = useCallback(() => {
    updateItemInCustomDeck(localDeck.id, currentIndex, editValue, currentItem, localDeck);
    const nextSentences = [...sentences];
    nextSentences[currentIndex] = { ...nextSentences[currentIndex], ar: editValue, translation: editValue };
    setLocalDeck({ ...localDeck, sentences: nextSentences });
    setIsEditing(false);
  }, [localDeck, currentIndex, editValue, currentItem, sentences]);

  /* ---------------- pronunciation ---------------- */
  const handleStartRecording = useCallback(async () => {
    if (isRecording) {
      cleanupRecording();
      return;
    }
    setTranscript('');
    transcriptRef.current = '';
    setUserAudioUrl(null);
    setEvalResult(null);
    setIsRecording(true);
    let sessionTranscript = '';

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('الميكروفون غير متوفر');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        setIsRecording(false);
        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          setUserAudioUrl(URL.createObjectURL(audioBlob));
          setIsEvaluating(true);
          try {
            const targetSpanish = spanishTextToPlay || questionText || '';
            let result = await evaluatePronunciation(audioBlob, targetSpanish, transcriptRef.current);

            /* The on-device recogniser can deliver its final text a moment after
               the recorder stops. Give it a short grace period before declaring
               the attempt un-analysable. */
            if (!result || result.isInconclusive) {
              const started = Date.now();
              while (!transcriptRef.current && Date.now() - started < 1800) {
                await new Promise((r) => setTimeout(r, 120));
              }
              if (transcriptRef.current) {
                result = await evaluatePronunciation(audioBlob, targetSpanish, transcriptRef.current);
              }
            }

            setEvalResult(result);
          } catch (evalErr) {
            console.warn('AI evaluation failed:', evalErr);
            setEvalResult({
              score: null,
              grade: 'تعذّر تحليل النطق',
              feedback: 'حدث خطأ أثناء التحليل. أعد المحاولة أو تحقق من الاتصال.',
              isInconclusive: true,
            });
          } finally {
            setIsEvaluating(false);
          }
        }
        if (recordingStreamRef.current) {
          try {
            recordingStreamRef.current.getTracks().forEach((t) => t.stop());
          } catch (e) {}
          recordingStreamRef.current = null;
        }
      };

      recorder.start();
    } catch (micErr) {
      console.warn('Microphone error:', micErr);
      setIsRecording(false);
      toast.show('تعذر فتح الميكروفون. تأكد من الصلاحيات.', 'error');
      return;
    }

    try {
      startSTT(
        'es-ES',
        (text) => {
          setTranscript(text);
          sessionTranscript = text;
          transcriptRef.current = text;
        },
        (err) => console.warn('STT warning:', err),
        () => {}
      );
    } catch (e) {
      console.warn('STT init error:', e);
    }
  }, [isRecording, cleanupRecording, spanishTextToPlay, questionText, toast]);

  /* ---------------- examples ---------------- */
  useEffect(() => {
    let cancelled = false;
    if (showExamples && currentWordEs) {
      if (examplesWordRef.current !== currentWordEs) {
        examplesWordRef.current = currentWordEs;
        setDynamicExamples([]);
        setExampleIndex(0);
      }
      setIsExamplesLoading(true);
      getDynamicExamples(currentWordEs, { example: cardExample })
        .then((exs) => {
          if (cancelled) return;
          setDynamicExamples(Array.isArray(exs) ? exs.filter((ex) => ex?.es) : []);
          setExampleIndex(0);
          setIsExamplesLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setDynamicExamples([]);
          setIsExamplesLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [showExamples, currentIndex, currentWordEs, cardExample]);

  const handleSearchOnline = useCallback(async () => {
    setIsOnlineSearch(true);
    setIsExamplesLoading(true);
    const exs = await getDynamicExamples(currentWordEs, { example: cardExample, forceOnline: true });
    const valid = Array.isArray(exs) ? exs.filter((ex) => ex?.es) : [];
    if (valid.length > 0) {
      setDynamicExamples(valid);
      setExampleIndex(0);
    } else {
      toast.show('لم أجد مثالاً جديداً الآن', 'info');
    }
    setIsOnlineSearch(false);
    setIsExamplesLoading(false);
  }, [currentWordEs, cardExample, toast]);

  const handleSaveCustomExample = useCallback(() => {
    const merged = saveCustomExample(currentWordEs, customExampleEs, customExampleAr);
    if (!merged) {
      setCustomExampleError('اكتب الجملة الإسبانية أولاً.');
      return;
    }
    setCustomExampleEs('');
    setCustomExampleAr('');
    setCustomExampleError('');
    setShowCustomExampleForm(false);
    examplesWordRef.current = '';
    setDynamicExamples(merged.filter((ex) => ex?.es));
    setExampleIndex(0);
    toast.show('تم حفظ المثال', 'success');
  }, [currentWordEs, customExampleEs, customExampleAr, toast]);

  const handleFinish = useCallback(() => {
    flushSrs();
    onBack();
  }, [onBack]);

  /* ---------------- empty deck ---------------- */
  if (sentences.length === 0) {
    return (
      <div className="rc-screen">
        <TopBar title={title} onBack={onBack} />
        <div className="rc-wrap" style={{ paddingTop: 40 }}>
          <div className="rc-empty">
            <div className="rc-empty__title">المجموعة فارغة</div>
            <div className="rc-empty__text">أضف بطاقات إلى هذه المجموعة لتبدأ الدراسة.</div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={onBack}>
              العودة
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentExample = dynamicExamples[exampleIndex] || null;
  const accuracy = sessionStats.reviews ? Math.round((sessionStats.ok / sessionStats.reviews) * 100) : 0;

  return (
    <div className="rc-screen rc-screen--flush" style={{ paddingBottom: 24 }}>
      <TopBar
        title={title}
        sub={`${pos + 1} من ${order.length}`}
        onBack={onBack}
        action={
          <button type="button" className="rc-iconbtn" onClick={() => setShowMenu(true)} aria-label="خيارات البطاقة">
            <MoreHorizontal size={22} />
          </button>
        }
      />

      {/* segmented progress */}
      <div className="rc-wrap" style={{ paddingTop: 2 }}>
        <div className="rc-progress" style={{ height: 6 }}>
          <div className="rc-progress__bar" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div
        className="rc-wrap"
        style={{ paddingTop: 14, display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 96px)' }}
      >
        {/* mode switch */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
          {prefs.translationVisible ? (
            <button
              type="button"
              className="rc-chip rc-chip--blue"
              style={{ height: 34, cursor: 'pointer' }}
              onClick={() => {
                setMode((m) => (m === 'ar-es' ? 'es-ar' : 'ar-es'));
                resetCardState();
              }}
            >
              <ArrowLeftRight size={14} />
              {mode === 'ar-es' ? 'عربي ← إسباني' : 'إسباني ← عربي'}
            </button>
          ) : (
            <span className="rc-chip" style={{ height: 34 }}>
              <EyeOff size={14} /> الترجمة مخفية
            </span>
          )}

          <div style={{ flex: 1 }} />

          {undoStack.length > 0 && (
            <button type="button" className="rc-chip" style={{ height: 34, cursor: 'pointer' }} onClick={handleUndo}>
              <Undo2 size={14} /> تراجع
            </button>
          )}
        </div>

        <div style={{ margin: 'auto 0', width: '100%' }}>
        {/* ---------- card ---------- */}
        <div className="rc-flash rc-slide-up" dir={mode === 'ar-es' ? 'rtl' : 'rtl'}>
          <span className="rc-chip">{mode === 'ar-es' ? 'المطلوب: بالإسبانية' : 'المطلوب: بالعربية'}</span>

          {mode === 'ar-es' && isCustom && isEditing ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <textarea
                className="rc-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={3}
                style={{ height: 'auto', padding: 12, lineHeight: 1.6 }}
                autoFocus
              />
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={handleSaveEdit}>
                <Check size={16} /> حفظ
              </button>
            </div>
          ) : (
            <h1
              className="rc-flash__word"
              onClick={() => {
                if (mode === 'ar-es' && isCustom && !showAnswer) {
                  setEditValue(questionText);
                  setIsEditing(true);
                }
              }}
              style={{ cursor: mode === 'ar-es' && isCustom && !showAnswer ? 'text' : 'default' }}
            >
              {mode === 'es-ar' ? (
                renderClickableSpanishText(questionText)
              ) : (
                <>
                  {questionText}
                  {isCustom && !showAnswer && !isEditing && (
                    <Edit2 size={14} color="var(--ink-3)" style={{ marginInlineStart: 6, verticalAlign: 'middle' }} />
                  )}
                </>
              )}
            </h1>
          )}

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="rc-iconbtn rc-iconbtn--solid"
              onClick={() => handlePlaySound(false)}
              aria-label="استماع للنطق"
            >
              <Volume2 size={20} />
            </button>
            <button
              type="button"
              className="rc-chip"
              style={{ height: 40, cursor: 'pointer' }}
              onClick={() => handlePlaySound(true)}
            >
              0.7x بطيء
            </button>
            <button
              type="button"
              className="rc-chip"
              style={{ height: 40, cursor: 'pointer' }}
              onClick={() => setShowExamples(true)}
            >
              <Sparkles size={14} /> أمثلة
            </button>
          </div>

          <AnimatePresence mode="wait">
            {showAnswer ? (
              <motion.div
                key="answer"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                style={{
                  marginTop: 6,
                  padding: '14px 16px',
                  background: 'var(--brand-soft)',
                  border: '1px solid color-mix(in srgb, var(--brand) 26%, transparent)',
                  borderRadius: 'var(--r-md)',
                  width: '100%',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--brand-ink)', marginBottom: 6 }}>
                  {mode === 'ar-es' ? 'الإجابة بالإسبانية' : 'الترجمة بالعربية'}
                </div>
                {isCustom && isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                    <textarea
                      className="rc-input"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      rows={2}
                      style={{ height: 'auto', padding: 10 }}
                    />
                    <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={handleSaveEdit}>
                      <Check size={16} /> حفظ
                    </button>
                  </div>
                ) : (
                  <div
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}
                  >
                    <div
                      style={{ fontSize: '1.22rem', fontWeight: 800, color: 'var(--ink)' }}
                      onClick={() => {
                        if (isCustom) {
                          setEditValue(answerText);
                          setIsEditing(true);
                        }
                      }}
                    >
                      {mode === 'ar-es' ? renderClickableSpanishText(answerText) : answerText || '(لا توجد ترجمة مسجلة)'}
                    </div>
                    {spanishTextToPlay && (
                      <button
                        type="button"
                        className="rc-iconbtn rc-iconbtn--solid"
                        onClick={() => handlePlaySound(false)}
                        aria-label="استماع"
                      >
                        <Volume2 size={18} />
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="rc-flash__hint">
                <EyeOff size={14} /> الإجابة مخفية — اضغط كشف الإجابة
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* ---------- actions ---------- */}
        <div style={{ marginTop: 14 }}>
          {showAnswer ? (
            <RatingBar onRate={handleRate} />
          ) : (
            <button type="button" className="rc-btn rc-btn--primary rc-btn--lg rc-btn--block" onClick={() => setShowAnswer(true)}>
              <Eye size={19} />
              كشف الإجابة
            </button>
          )}
        </div>

        {/* mic row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 14 }}>
          <button
            type="button"
            className="mic-btn"
            onClick={handleStartRecording}
            aria-label={isRecording ? 'إيقاف التسجيل' : 'تسجيل النطق'}
            style={{
              background: isRecording ? 'var(--red)' : 'var(--brand)',
              boxShadow: '0 6px 18px var(--brand-ring)',
              width: 58,
              height: 58,
            }}
          >
            {isRecording ? (
              <motion.div animate={{ scale: [1, 1.18, 1] }} transition={{ repeat: Infinity, duration: 1.1 }}>
                <Square size={20} />
              </motion.div>
            ) : (
              <Mic size={25} />
            )}
          </button>
          <div className="rc-sub" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
            {isRecording ? 'جاري الاستماع… اضغط للإنهاء' : 'تدرّب على النطق'}
          </div>
        </div>

        {isRecording && (
          <div style={{ textAlign: 'center', marginTop: 8, color: 'var(--red-ink)', fontWeight: 800, fontSize: '0.82rem' }}>
            🔴 استمع… تحدث بالإسبانية الآن
          </div>
        )}

        {isEvaluating && (
          <div className="rc-card rc-card--tint" style={{ marginTop: 12, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--purple-ink)', fontWeight: 800, fontSize: '0.86rem' }}>
              <RotateCw size={18} className="animate-spin" /> جاري تحليل النطق…
            </div>
          </div>
        )}

        {userAudioUrl && !isEvaluating && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rc-card"
            style={{ marginTop: 12 }}
          >
            <div className="rc-row-between" style={{ marginBottom: 8 }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', display: 'flex', gap: 6, alignItems: 'center' }}>
                <Sparkles size={16} color="var(--purple)" /> تقييم النطق
              </div>
              <span className="rc-chip rc-chip--purple">
                {evalResult?.isAiWhisper ? 'Whisper AI' : 'تحليل صوتي'}
              </span>
            </div>

            {evalResult && (
              <>
                <div
                  className="rc-num"
                  style={{
                    fontSize: '2.2rem',
                    fontWeight: 800,
                    textAlign: 'center',
                    color:
                      evalResult.score == null
                        ? 'var(--ink-3)'
                        : evalResult.score >= 85
                          ? 'var(--brand)'
                          : evalResult.score >= 70
                            ? 'var(--amber)'
                            : 'var(--red)',
                    lineHeight: 1.1,
                  }}
                >
                  {evalResult.score == null ? '—' : `${evalResult.score}%`}
                </div>
                <div style={{ textAlign: 'center', fontWeight: 800, marginTop: 2 }}>{evalResult.grade}</div>
                {evalResult.feedback && (
                  <p className="rc-sub" style={{ textAlign: 'center', marginTop: 6 }}>
                    {evalResult.feedback}
                  </p>
                )}
              </>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <audio src={userAudioUrl} controls style={{ height: 34, maxWidth: 200 }} />
              <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" onClick={() => handlePlaySound(false)}>
                <Volume2 size={15} /> الأصل
              </button>
              <button type="button" className="rc-btn rc-btn--soft rc-btn--sm" onClick={handleStartRecording}>
                <RotateCcw size={15} /> أعد
              </button>
            </div>
          </motion.div>
        )}

        </div>

        {/* prev / next */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 'auto', paddingTop: 18 }}>
          <button
            type="button"
            className="rc-btn rc-btn--ghost"
            onClick={handlePrev}
            disabled={pos === 0}
            style={{ flex: 1 }}
          >
            <ChevronRight size={18} />
            السابق
          </button>
          <button type="button" className="rc-btn rc-btn--blue" onClick={handleNext} style={{ flex: 1 }}>
            {pos < order.length - 1 ? 'تالٍ' : 'إنهاء'}
            <ChevronLeft size={18} />
          </button>
        </div>
      </div>

      {/* ---------- card menu ---------- */}
      <Sheet open={showMenu} onClose={() => setShowMenu(false)} title="خيارات البطاقة" desc={currentWordEs}>
        <div className="rc-card rc-card--flush">
          <button type="button" className="rc-row" onClick={() => { setShowExamples(true); setShowMenu(false); }}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Sparkles size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">أمثلة واقعية</div>
              <div className="rc-row__sub">جمل من الإنترنت مع الترجمة</div>
            </div>
          </button>
          <button type="button" className="rc-row" onClick={() => { handleHideTemporarily(); setShowMenu(false); }}>
            <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <EyeOff size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">حفظتها — أخفِ مؤقتاً</div>
              <div className="rc-row__sub">تُستبعد من المراجعة حتى تستعيدها</div>
            </div>
          </button>
          <button type="button" className="rc-row" onClick={() => { handleRestoreHidden(); setShowMenu(false); }}>
            <div className="rc-row__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <RotateCcw size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">استعادة المخفية</div>
              <div className="rc-row__sub">إرجاع كل الكلمات المخفية للمراجعة</div>
            </div>
          </button>
          <button type="button" className="rc-row" onClick={() => { handleMoveToMix(); setShowMenu(false); }}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <FolderInput size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">نقل إلى مجموعة mix</div>
              <div className="rc-row__sub">حذفها من هنا وإضافتها هناك</div>
            </div>
          </button>
          <button type="button" className="rc-row rc-row--danger" onClick={() => { handleDeleteCard(); setShowMenu(false); }}>
            <div className="rc-row__icon" style={{ background: 'var(--red-soft)', color: 'var(--red-ink)' }}>
              <Trash2 size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">حذف البطاقة</div>
              <div className="rc-row__sub">حذف نهائي من المجموعة</div>
            </div>
          </button>
        </div>
      </Sheet>

      {/* ---------- examples panel (inline, no overlay: works on every WebView) ---------- */}
      {showExamples && (
        <div
          style={{
            position: 'fixed',
            insetInline: 0,
            bottom: 0,
            zIndex: 150,
            background: 'var(--surface)',
            borderTop: '1px solid var(--line)',
            borderRadius: '22px 22px 0 0',
            boxShadow: '0 -10px 30px rgba(0,0,0,0.28)',
            maxHeight: '72dvh',
            overflowY: 'auto',
            padding: '14px 16px calc(16px + var(--safe-b))',
            direction: 'rtl',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div>
              <div className="rc-h3">أمثلة واقعية</div>
              <div className="rc-sub rc-es" style={{ fontSize: '0.85rem' }}>
                {currentWordEs}
              </div>
            </div>
            <button
              type="button"
              className="rc-iconbtn rc-iconbtn--solid"
              onClick={() => setShowExamples(false)}
              aria-label="إغلاق الأمثلة"
            >
              <X size={18} />
            </button>
          </div>

          {isExamplesLoading && dynamicExamples.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--ink-3)' }}>
              <RotateCw size={20} className="animate-spin" style={{ marginBottom: 8 }} />
              <div className="rc-sub">جاري البحث عن مثال…</div>
            </div>
          ) : currentExample ? (
            <div className="rc-card rc-card--tint" style={{ textAlign: 'center' }}>
              <div className="rc-es" style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.5 }}>
                {renderClickableSpanishText(currentExample.es)}
              </div>
              {currentExample.ar && (
                <div style={{ marginTop: 8, fontSize: '1rem', fontWeight: 600, color: 'var(--ink-2)' }}>
                  {currentExample.ar}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" onClick={() => playTTS(currentExample.es, 'es-ES')}>
                  <Volume2 size={15} /> استماع
                </button>
                {dynamicExamples.length > 1 && (
                  <button
                    type="button"
                    className="rc-btn rc-btn--ghost rc-btn--sm"
                    onClick={() => setExampleIndex((p) => (p + 1) % dynamicExamples.length)}
                  >
                    <RotateCw size={15} /> مثال آخر ({exampleIndex + 1}/{dynamicExamples.length})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rc-card rc-card--tint" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>{currentWordEs}</div>
              <div className="rc-sub">
                {currentWordAr
                  ? 'لا توجد جملة محفوظة لهذه البطاقة بعد — جرّب «بحث في الإنترنت» أو أضف مثالًا مخصصًا.'
                  : 'هذه البطاقة لا تحتوي كلمة إسبانية صحيحة. عدّلها من «تعديل المجموعة».'}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="rc-btn rc-btn--ghost rc-btn--sm"
              onClick={handleSearchOnline}
              disabled={isOnlineSearch || isExamplesLoading}
            >
              {isOnlineSearch || isExamplesLoading ? <RotateCw size={15} className="animate-spin" /> : <Search size={15} />}
              بحث في الإنترنت
            </button>
            <button type="button" className="rc-btn rc-btn--soft rc-btn--sm" onClick={() => setShowCustomExampleForm((v) => !v)}>
              <Plus size={15} /> مثال مخصص
            </button>
          </div>

          {showCustomExampleForm && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              <input
                className="rc-input rc-es"
                value={customExampleEs}
                onChange={(e) => setCustomExampleEs(e.target.value)}
                placeholder="Spanish sentence…"
                style={{ direction: 'ltr' }}
              />
              <input
                className="rc-input"
                value={customExampleAr}
                onChange={(e) => setCustomExampleAr(e.target.value)}
                placeholder="الترجمة بالعربية (اختياري)"
              />
              {customExampleError && (
                <span style={{ color: 'var(--red-ink)', fontSize: '0.8rem', fontWeight: 700 }}>{customExampleError}</span>
              )}
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={handleSaveCustomExample}>
                <Check size={15} /> حفظ المثال
              </button>
            </div>
          )}

          <button type="button" className="rc-btn rc-btn--ghost rc-btn--block" style={{ marginTop: 12 }} onClick={() => setShowExamples(false)}>
            <CornerUpLeft size={16} /> العودة إلى البطاقة
          </button>
        </div>
      )}

      {/* ---------- session summary ---------- */}
      <Sheet open={showSummary} onClose={handleFinish} title="أحسنت! 🎉" desc="ملخص الجلسة">
        <div className="rc-statgrid" style={{ marginBottom: 14 }}>
          <div className="rc-stat">
            <div className="rc-stat__val rc-num">{sessionStats.reviews}</div>
            <div className="rc-stat__label">مراجعة</div>
          </div>
          <div className="rc-stat">
            <div className="rc-stat__val rc-num">{accuracy}%</div>
            <div className="rc-stat__label">دقة</div>
          </div>
        </div>
        <button type="button" className="rc-btn rc-btn--primary rc-btn--block" onClick={handleFinish}>
          <Check size={18} /> إنهاء الجلسة
        </button>
        <button
          type="button"
          className="rc-btn rc-btn--ghost rc-btn--block"
          style={{ marginTop: 8 }}
          onClick={() => {
            setShowSummary(false);
            setOrder(sentences.map((_, i) => i));
            setPos(0);
            setAnswered(0);
            setSessionStats({ reviews: 0, ok: 0, newWords: 0 });
            resetCardState();
          }}
        >
          <RotateCcw size={16} /> جلسة جديدة
        </button>
      </Sheet>

      <WordTranslationModal
        isOpen={showWordModal}
        word={selectedWord}
        translation={selectedWordTranslation}
        isLoading={isWordTranslating}
        deckTitle={localDeck?.title}
        onClose={() => setShowWordModal(false)}
        onPlayNormal={() => playTTS(selectedWord, 'es-ES', null, 0.9)}
        onPlaySlow={() => playTTS(selectedWord, 'es-ES', null, 0.5)}
        onSaveWord={handleSaveWordForReview}
      />
    </div>
  );
};
