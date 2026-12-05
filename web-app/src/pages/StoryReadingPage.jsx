import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Play,
  Pause,
  Eye,
  EyeOff,
  SkipBack,
  SkipForward,
  Trash2,
  Mic,
  Gauge,
  Settings2,
  Volume2,
  Check,
  Headphones,
  Type,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { Sheet } from '../ui/Sheet';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';
import { WordTranslationModal } from '../components/WordTranslationModal';
import { playTTS, playSentenceWithKaraoke, stopTTS, startSTT, getSpanishVoices, previewVoice } from '../logic/speech';
import { translateSpanishWord, cleanSpanishWord } from '../logic/wordTranslator';
import { saveWordToDeck } from '../logic/storage';
import { getPrefs, setPref, patchPrefs, PREFS_EVENT, SPEEDS, PAUSES, enableBeginnerMode } from '../logic/prefs';
import { getWordTranslation } from '../data/storyGloss';
import { getCachedGloss, missingWords, resolveGlosses, normWord } from '../logic/glossCache';

const SPEED_LABELS = { 0.5: '0.5x', 0.75: '0.75x', 1: '1.0x', 1.25: '1.25x', 1.5: '1.5x', 2: '2.0x' };
const PAUSE_LABELS = { 0: 'بدون وقف', 1000: '1 ثانية', 2000: '2 ثانية', 3000: '3 ثوان', 5000: '5 ثوان' };

const titleOf = (story) =>
  story?.title?.['ar-SA'] || story?.title?.['en-US'] || (typeof story?.title === 'string' ? story.title : '') || 'قصة';

export const StoryReadingPage = ({ story, onBack, onDeleteDeck }) => {
  const sentences = useMemo(() => (Array.isArray(story?.sentences) ? story.sentences : []), [story]);
  const toast = useToast();
  const confirm = useConfirm();

  const [prefs, setPrefsState] = useState(() => getPrefs());
  const [activeIndex, setActiveIndex] = useState(0);
  const [wordIndex, setWordIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVoices, setShowVoices] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [voices, setVoices] = useState([]);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [glosses, setGlosses] = useState({});
  const [pendingGlosses, setPendingGlosses] = useState(() => new Set());

  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedWordTranslation, setSelectedWordTranslation] = useState('');
  const [isWordTranslating, setIsWordTranslating] = useState(false);
  const [showWordModal, setShowWordModal] = useState(false);

  const playCancelRef = useRef(null);
  const timerRef = useRef(null);
  const activeRef = useRef(0);
  const playFromRef = useRef(null);

  useEffect(() => {
    const onChange = (e) => setPrefsState(e?.detail || getPrefs());
    window.addEventListener(PREFS_EVENT, onChange);
    return () => window.removeEventListener(PREFS_EVENT, onChange);
  }, []);

  const stopAll = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (playCancelRef.current) {
      try {
        playCancelRef.current();
      } catch (e) {}
      playCancelRef.current = null;
    }
    stopTTS();
    setIsPlaying(false);
    setWordIndex(-1);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  const playSentence = useCallback(
    (index) => {
      const sentence = sentences[index];
      if (!sentence) return;
      stopAll();
      activeRef.current = index;
      setActiveIndex(index);
      setIsPlaying(true);

      const text = sentence.es || sentence.text || sentence.translation || '';
      const cancel = playSentenceWithKaraoke(
        text,
        'es-ES',
        getPrefs().speed,
        (wi) => {
          if (wi >= 0) setWordIndex(wi);
          else setWordIndex(-1);
        },
        () => {
          playCancelRef.current = null;
          const p = getPrefs();
          if (p.readMode === 'manual') {
            setIsPlaying(false);
            setWordIndex(-1);
            return;
          }
          if (index < sentences.length - 1) {
            const wait = Math.max(150, Number(p.pauseMs) || 0);
            timerRef.current = setTimeout(() => {
              if (playFromRef.current) playFromRef.current(index + 1);
            }, wait);
          } else {
            setIsPlaying(false);
            setWordIndex(-1);
          }
        }
      );
      playCancelRef.current = cancel;
    },
    [sentences, stopAll]
  );

  playFromRef.current = playSentence;

  const togglePlay = useCallback(() => {
    if (isPlaying) stopAll();
    else playSentence(activeRef.current);
  }, [isPlaying, stopAll, playSentence]);

  const goTo = useCallback(
    (index, autoPlay = false) => {
      const clamped = Math.max(0, Math.min(sentences.length - 1, index));
      stopAll();
      activeRef.current = clamped;
      setActiveIndex(clamped);
      setWordIndex(-1);
      if (autoPlay) playSentence(clamped);
    },
    [sentences.length, stopAll, playSentence]
  );

  const current = sentences[activeIndex] || {};
  const esText = current.es || current.text || current.translation || '';
  const arText = current.ar || current.translation || current.text || '';
  const words = useMemo(() => esText.split(/\s+/).filter(Boolean), [esText]);

  /* Interlinear glosses: dictionary first, then the permanent cache, then a
     one-time automatic lookup for the words nobody knows yet. */
  useEffect(() => {
    if (!prefs.translationVisible || !words.length) {
      setGlosses({});
      setPendingGlosses(new Set());
      return undefined;
    }

    const local = {};
    words.forEach((w) => {
      const fromDict = getWordTranslation(w, esText, arText, {});
      const fromCache = fromDict || getCachedGloss(w);
      if (fromCache) local[normWord(w)] = fromCache;
    });
    setGlosses(local);

    const missing = missingWords(words, (w) => getWordTranslation(w, esText, arText, {}));
    if (!missing.length) {
      setPendingGlosses(new Set());
      return undefined;
    }

    setPendingGlosses(new Set(missing.map(normWord)));
    let cancelled = false;
    resolveGlosses(missing, {
      onResult: (word, translation) => {
        if (cancelled) return;
        setGlosses((prev) => (prev[word] ? prev : { ...prev, [word]: translation }));
        setPendingGlosses((prev) => {
          if (!prev.has(word)) return prev;
          const next = new Set(prev);
          next.delete(word);
          return next;
        });
      },
    })
      .then(() => {
        if (!cancelled) setPendingGlosses(new Set());
      })
      .catch(() => {
        if (!cancelled) setPendingGlosses(new Set());
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndex, esText, arText, words, prefs.translationVisible]);

  const handleWordClick = async (rawWord) => {
    stopAll();
    const clean = cleanSpanishWord(rawWord);
    if (!clean) return;
    const known = getWordTranslation(rawWord, esText, arText, {});
    setSelectedWord(clean);
    setSelectedWordTranslation(known || '');
    setIsWordTranslating(!known);
    setShowWordModal(true);
    playTTS(clean, 'es-ES', null, 0.9);

    if (!known) {
      try {
        const trans = await translateSpanishWord(clean);
        setSelectedWordTranslation(trans);
      } catch (e) {
        setSelectedWordTranslation('ترجمة غير متوفرة');
      } finally {
        setIsWordTranslating(false);
      }
    }
  };

  const handleSaveWord = () => {
    if (!selectedWord) return;
    saveWordToDeck(titleOf(story), selectedWord, selectedWordTranslation);
    setShowWordModal(false);
    toast.show(`تم حفظ «${selectedWord}» في كلماتي ⭐`, 'success');
  };

  const startRecording = () => {
    stopAll();
    setIsRecording(true);
    let captured = '';
    let done = false;

    const finish = (ok, text) => {
      if (done) return;
      done = true;
      setIsRecording(false);
      if (ok) {
        toast.show(`نطق جيد 🎯 ${text ? `— «${text}»` : ''}`, 'success');
      } else {
        toast.show('لم أفهم النطق، حاول مرة أخرى 🎙️', 'error');
      }
    };

    try {
      startSTT(
        'es-ES',
        (text, isFinal) => {
          captured = text || captured;
          if (isFinal) {
            const cleanSpoken = String(text).toLowerCase().replace(/[.,?!¿¡;:()]/g, '').trim();
            const cleanTarget = String(esText).toLowerCase().replace(/[.,?!¿¡;:()]/g, '').trim();
            const spoken = new Set(cleanSpoken.split(/\s+/).filter(Boolean));
            const target = cleanTarget.split(/\s+/).filter(Boolean);
            const hits = target.filter((w) => spoken.has(w)).length;
            finish(target.length ? hits / target.length >= 0.6 : false, text);
          }
        },
        (err) => {
          console.warn('STT error', err);
          finish(false);
        },
        () => finish(false, captured)
      );
    } catch (e) {
      finish(false);
    }
  };

  const openVoices = async () => {
    setShowVoices(true);
    setVoicesLoading(true);
    const list = await getSpanishVoices(true);
    setVoices(list);
    setVoicesLoading(false);
  };

  const chooseVoice = (voice) => {
    patchPrefs({
      voiceIndex: voice.native ? voice.index : null,
      voiceURI: voice.native ? null : voice.uri,
      voiceName: voice.name,
    });
    previewVoice(voice);
    toast.show(`الصوت: ${voice.name}`, 'success');
  };

  if (!sentences.length) {
    return (
      <div className="rc-screen">
        <TopBar title="قصة" onBack={onBack} />
        <div className="rc-wrap" style={{ paddingTop: 40 }}>
          <div className="rc-empty">
            <div className="rc-empty__title">القصة فارغة</div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={onBack}>
              العودة
            </button>
          </div>
        </div>
      </div>
    );
  }

  const readingSize = prefs.largeText ? '1.6rem' : '1.3rem';
  const showTranslation = prefs.translationVisible;

  return (
    <div className="rc-screen" style={{ paddingBottom: 132 }}>
      <TopBar
        title={titleOf(story)}
        sub={`${activeIndex + 1} من ${sentences.length}`}
        onBack={() => {
          stopAll();
          onBack();
        }}
        action={
          <button type="button" className="rc-iconbtn" onClick={() => setShowMenu(true)} aria-label="خيارات">
            <Settings2 size={20} />
          </button>
        }
      />

      <div
        className="rc-wrap"
        style={{ paddingTop: 8, minHeight: 'calc(100dvh - 168px)', display: 'flex', flexDirection: 'column' }}
      >
        <div className="rc-progress" style={{ height: 5, marginBottom: 14 }}>
          <div className="rc-progress__bar" style={{ width: `${((activeIndex + 1) / sentences.length) * 100}%` }} />
        </div>

        {/* ---------- THE ONLY RENDERED SLIDE ---------- */}
        <div
          key={activeIndex}
          data-story-slide={activeIndex}
          className="rc-card rc-slide-up"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 14,
            marginBottom: 12,
          }}
        >
          <div dir="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 8px', alignItems: 'flex-start' }}>
            {words.map((rawWord, wIdx) => {
              const highlighted = wordIndex === wIdx;
              return (
                <button
                  key={`${rawWord}-${wIdx}`}
                  type="button"
                  onClick={() => handleWordClick(rawWord)}
                  onDoubleClick={() => handleWordClick(rawWord)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 44,
                    padding: '2px 6px',
                    borderRadius: 10,
                    border: 0,
                    background: highlighted ? 'var(--amber-soft)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  aria-label={`كلمة ${rawWord}`}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-es)',
                      fontSize: readingSize,
                      fontWeight: 700,
                      lineHeight: 1.35,
                      color: highlighted ? 'var(--amber-ink)' : 'var(--ink)',
                      letterSpacing: '0.2px',
                    }}
                  >
                    {rawWord}
                  </span>
                  {showTranslation && (
                    <span
                      dir="rtl"
                      style={{
                        fontSize: prefs.largeText ? '1.15rem' : '1rem',
                        fontWeight: 600,
                        color: highlighted ? 'var(--amber-ink)' : 'var(--ink-3)',
                        marginTop: 3,
                        minHeight: '1.1em',
                      }}
                    >
                      {glosses[normWord(rawWord)] ||
                        (pendingGlosses.has(normWord(rawWord)) ? '⋯' : '') ||
                        '\u00A0'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {showTranslation && arText && (
            <div
              dir="rtl"
              style={{
                borderTop: '1px dashed var(--line)',
                paddingTop: 12,
                fontSize: '1.02rem',
                fontWeight: 600,
                color: 'var(--ink-2)',
                lineHeight: 1.7,
              }}
            >
              {arText}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <button
            type="button"
            className="rc-btn rc-btn--ghost rc-btn--sm"
            onClick={() => goTo(activeIndex - 1)}
            disabled={activeIndex === 0}
          >
            <SkipBack size={16} /> السابق
          </button>

          <button
            type="button"
            className="rc-chip"
            style={{ height: 40, cursor: 'pointer' }}
            onClick={() => {
              setPref('translationVisible', !showTranslation);
              setPrefsState(getPrefs());
            }}
          >
            {showTranslation ? <Eye size={15} /> : <EyeOff size={15} />}
            {showTranslation ? 'إخفاء الترجمة' : 'إظهار الترجمة'}
          </button>

          <button
            type="button"
            className="rc-btn rc-btn--ghost rc-btn--sm"
            onClick={() => goTo(activeIndex + 1, prefs.readMode === 'manual')}
            disabled={activeIndex >= sentences.length - 1}
          >
            التالي <SkipForward size={16} />
          </button>
        </div>
      </div>

      {/* ---------- bottom player ---------- */}
      <div
        style={{
          position: 'fixed',
          insetInline: 0,
          bottom: 0,
          background: 'color-mix(in srgb, var(--surface) 92%, transparent)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--line)',
          padding: '10px 14px calc(10px + var(--safe-b))',
          zIndex: 90,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: 'var(--maxw)', margin: '0 auto' }}>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'إيقاف' : 'تشغيل'}
            style={{
              width: 56,
              height: 56,
              minWidth: 56,
              borderRadius: '50%',
              border: 0,
              background: isPlaying ? 'var(--red)' : 'var(--brand)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 8px 20px var(--brand-ring)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
          </button>

          <button
            type="button"
            className="rc-chip"
            style={{ height: 44, cursor: 'pointer', minWidth: 62, justifyContent: 'center' }}
            onClick={() => setShowSettings(true)}
            aria-label="سرعة القراءة والوقف"
          >
            <Gauge size={15} /> {SPEED_LABELS[prefs.speed] || '1.0x'}
          </button>

          <button
            type="button"
            className="rc-chip"
            style={{ height: 44, cursor: 'pointer' }}
            onClick={() => {
              setPref('translationVisible', !showTranslation);
              setPrefsState(getPrefs());
            }}
            aria-label="الترجمة"
          >
            {showTranslation ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>

          <button
            type="button"
            className="rc-chip"
            style={{ height: 44, cursor: 'pointer' }}
            onClick={openVoices}
            aria-label="الصوت"
          >
            <Headphones size={15} />
          </button>

          <button
            type="button"
            className="rc-chip"
            style={{ height: 44, cursor: 'pointer', marginInlineStart: 'auto' }}
            onClick={() => setShowSettings(true)}
            aria-label="إعدادات القراءة"
          >
            {prefs.readMode === 'manual' ? 'يدوي' : 'مستمر'}
          </button>
        </div>
      </div>

      {/* ---------- reading settings ---------- */}
      <Sheet open={showSettings} onClose={() => setShowSettings(false)} title="إعدادات القراءة" desc="السرعة والوقف والوضع">
        <div className="rc-eyebrow" style={{ marginBottom: 8 }}>
          السرعة
        </div>
        <div className="rc-seg" style={{ marginBottom: 16 }}>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              className={`rc-seg__item${prefs.speed === s ? ' is-active' : ''}`}
              onClick={() => {
                setPref('speed', s);
                setPrefsState(getPrefs());
              }}
            >
              {SPEED_LABELS[s]}
            </button>
          ))}
        </div>

        <div className="rc-eyebrow" style={{ marginBottom: 8 }}>
          الوقف بين الجمل
        </div>
        <div className="rc-seg" style={{ marginBottom: 16 }}>
          {PAUSES.map((p) => (
            <button
              key={p}
              type="button"
              className={`rc-seg__item${prefs.pauseMs === p ? ' is-active' : ''}`}
              onClick={() => {
                setPref('pauseMs', p);
                setPrefsState(getPrefs());
              }}
            >
              {PAUSE_LABELS[p] || `${p / 1000} ث`}
            </button>
          ))}
        </div>

        <div className="rc-eyebrow" style={{ marginBottom: 8 }}>
          وضع القراءة
        </div>
        <div className="rc-seg" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`rc-seg__item${prefs.readMode === 'continuous' ? ' is-active' : ''}`}
            onClick={() => {
              setPref('readMode', 'continuous');
              setPrefsState(getPrefs());
            }}
          >
            قراءة مستمرة
          </button>
          <button
            type="button"
            className={`rc-seg__item${prefs.readMode === 'manual' ? ' is-active' : ''}`}
            onClick={() => {
              setPref('readMode', 'manual');
              setPrefsState(getPrefs());
            }}
          >
            خطوة بخطوة
          </button>
        </div>

        <button
          type="button"
          className="rc-btn rc-btn--soft rc-btn--block"
          onClick={() => {
            enableBeginnerMode();
            setPrefsState(getPrefs());
            toast.show('تم تفعيل وضع المبتدئ: ترجمة + 0.75x + وقف 3 ثوان + خط أكبر', 'success');
          }}
        >
          <Type size={17} /> وضع المبتدئ (إعداد جاهز)
        </button>
      </Sheet>

      {/* ---------- voices ---------- */}
      <Sheet open={showVoices} onClose={() => setShowVoices(false)} title="اختيار الصوت" desc="أصوات إسبانية مثبتة على جهازك">
        {voicesLoading ? (
          <div style={{ padding: 20, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 8px' }} />
            <span className="rc-sub">جاري قراءة الأصوات…</span>
          </div>
        ) : voices.length === 0 ? (
          <div className="rc-card rc-card--tint" style={{ textAlign: 'center' }}>
            <div className="rc-h3" style={{ marginBottom: 4 }}>
              لا توجد أصوات إسبانية مثبتة
            </div>
            <div className="rc-sub">ثبّت حزمة الصوت الإسباني من إعدادات النظام ← تحويل النص إلى كلام.</div>
          </div>
        ) : (
          <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
            {voices.map((v) => {
              const selected = (v.native && prefs.voiceIndex === v.index) || (!v.native && prefs.voiceURI === v.uri);
              return (
                <button
                  key={v.id}
                  type="button"
                  className="rc-row"
                  onClick={() => chooseVoice(v)}
                  style={{ cursor: 'pointer' }}
                >
                  <div
                    className="rc-row__icon"
                    style={{
                      background: selected ? 'var(--brand-soft)' : 'var(--surface-2)',
                      color: selected ? 'var(--brand-ink)' : 'var(--ink-2)',
                    }}
                  >
                    <Volume2 size={17} />
                  </div>
                  <div className="rc-row__main">
                    <div className="rc-row__title">{v.name}</div>
                    <div className="rc-row__sub">
                      {v.lang} · {v.native ? 'Native' : 'Web'}
                    </div>
                  </div>
                  {selected && <Check size={18} style={{ color: 'var(--brand)' }} />}
                </button>
              );
            })}
          </div>
        )}

        <button type="button" className="rc-btn rc-btn--primary rc-btn--block" onClick={() => previewVoice(null)}>
          <Volume2 size={17} /> تجربة النطق
        </button>
      </Sheet>

      {/* ---------- menu ---------- */}
      <Sheet open={showMenu} onClose={() => setShowMenu(false)} title="خيارات" desc={titleOf(story)}>
        <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
          <button type="button" className="rc-row" onClick={() => { setShowMenu(false); setShowSettings(true); }}>
            <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <Settings2 size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">إعدادات القراءة</div>
              <div className="rc-row__sub">السرعة، الوقف، الوضع</div>
            </div>
          </button>
          <button type="button" className="rc-row" onClick={() => { setShowMenu(false); openVoices(); }}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Headphones size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">اختيار الصوت</div>
              <div className="rc-row__sub">{prefs.voiceName || 'افتراضي'}</div>
            </div>
          </button>
          <button
            type="button"
            className="rc-row"
            onClick={() => {
              setShowMenu(false);
              startRecording();
            }}
          >
            <div className="rc-row__icon" style={{ background: 'var(--red-soft)', color: 'var(--red-ink)' }}>
              <Mic size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">{isRecording ? 'جاري الاستماع…' : 'تدرّب على النطق'}</div>
              <div className="rc-row__sub">اقرأ الجملة الحالية بصوتك</div>
            </div>
          </button>
        </div>

        {onDeleteDeck && (
          <button
            type="button"
            className="rc-btn rc-btn--danger rc-btn--block"
            onClick={async () => {
              const ok = await confirm({
                title: 'حذف القصة',
                body: 'سيتم حذف هذه القصة نهائيًا.',
                danger: true,
                confirmLabel: 'حذف',
              });
              if (ok) onDeleteDeck(story);
            }}
          >
            <Trash2 size={17} /> حذف القصة
          </button>
        )}
      </Sheet>

      <WordTranslationModal
        isOpen={showWordModal}
        word={selectedWord}
        translation={selectedWordTranslation}
        isLoading={isWordTranslating}
        deckTitle={story?.title}
        onClose={() => setShowWordModal(false)}
        onPlayNormal={() => playTTS(selectedWord, 'es-ES', null, 0.9)}
        onPlaySlow={() => playTTS(selectedWord, 'es-ES', null, 0.5)}
        onSaveWord={handleSaveWord}
      />
    </div>
  );
};
