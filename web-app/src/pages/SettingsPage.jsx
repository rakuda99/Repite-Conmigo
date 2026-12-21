import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Moon,
  Palette,
  Sun,
  Monitor,
  Volume2,
  Play,
  Cloud,
  LogOut,
  Target,
  Download,
  UploadCloud,
  Wrench,
  Search,
  RotateCcw,
  KeyRound,
  Trash2,
  ChevronLeft,
  Check,
  Bell,
  Headphones,
  Eye,
  EyeOff,
  Type,
  Sparkles,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { Sheet } from '../ui/Sheet';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';
import { useSync } from '../logic/useSync';
import { useProgressSync } from '../logic/useProgressSync';
import ReviewVideo from '../ui/ReviewVideo';
import { reviewByClip } from '../data/reviews';
import { unhideAllTemporarilyHidden } from '../logic/storage';
import { WordDuplicatesModal } from '../components/WordDuplicatesModal';
import { getStoredSpeechRate, playTTS, getSpanishVoices, previewVoice } from '../logic/speech';
import { getVideoAfterLesson, setVideoAfterLesson } from '../logic/videoStudy';
import { DEFAULT_GROQ_KEY } from '../logic/pronunciationEvaluator';
import {
  getThemePref,
  setThemePref,
  ACCENTS,
  getAccent,
  setAccent,
  BG_TINTS,
  getBgTint,
  setBgTint,
  FONT_SCALES,
  getFontScale,
  setFontScale,
} from '../logic/theme';
import { getGoal, setGoal, exportSrs, importSrs, getMetrics } from '../logic/srs';
import {
  getPrefs,
  setPref,
  patchPrefs,
  PREFS_EVENT,
  SPEEDS,
  PAUSES,
  enableBeginnerMode,
  disableBeginnerMode,
} from '../logic/prefs';

const SPEED_LABELS = { 0.5: '0.5x', 0.75: '0.75x', 1: '1.0x', 1.25: '1.25x', 1.5: '1.5x', 2: '2.0x' };
const PAUSE_LABELS = { 0: 'بدون', 1000: '1ث', 2000: '2ث', 3000: '3ث', 5000: '5ث' };

const Group = ({ title, children }) => (
  <>
    <div className="rc-eyebrow" style={{ margin: '18px 4px 8px' }}>
      {title}
    </div>
    <div className="rc-card rc-card--flush" style={{ marginBottom: 4 }}>
      {children}
    </div>
  </>
);

const Switch = ({ checked, onChange, label }) => (
  <label className="switch" aria-label={label}>
    <input type="checkbox" checked={checked} onChange={onChange} />
    <span className="slider round" />
  </label>
);

export const SettingsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const { user, syncStatus, lastSync, login, loginAnonymously, logout, resetPassword, forceSync } = useSync();
  const {
    state: progressState,
    lastSyncAt: progressLastSync,
    pullNow: pullProgressNow,
    pushNow: pushProgressNow,
  } = useProgressSync();

  const [themePref, setThemePrefState] = useState(() => getThemePref());
  const [accent, setAccentState] = useState(() => getAccent());
  const [bgTint, setBgTintState] = useState(() => getBgTint());
  const [fontScale, setFontScaleState] = useState(() => getFontScale());
  const [showReviewPreview, setShowReviewPreview] = useState(false);
  const [videoAfter, setVideoAfterMode] = useState(() => getVideoAfterLesson());
  const [speechRate, setSpeechRate] = useState(() => getStoredSpeechRate());
  const [goal, setGoalState] = useState(() => getGoal());
  const [autoplay, setAutoplay] = useState(() => {
    try {
      return localStorage.getItem('repite_autoplay_tts') !== '0';
    } catch {
      return true;
    }
  });
  const [notifications, setNotifications] = useState(() => {
    try {
      return localStorage.getItem('repite_notifications') !== '0';
    } catch {
      return true;
    }
  });
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem('repite_groq_api_key') || localStorage.getItem('repite_gemini_api_key') || DEFAULT_GROQ_KEY
  );
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false);
  const [prefs, setPrefsState] = useState(() => getPrefs());
  const [showVoices, setShowVoices] = useState(false);
  const [voices, setVoices] = useState([]);
  const [voicesLoading, setVoicesLoading] = useState(false);

  useEffect(() => {
    const onChange = (e) => setPrefsState(e?.detail || getPrefs());
    window.addEventListener(PREFS_EVENT, onChange);
    return () => window.removeEventListener(PREFS_EVENT, onChange);
  }, []);

  const openVoices = async () => {
    setShowVoices(true);
    setVoicesLoading(true);
    setVoices(await getSpanishVoices(true));
    setVoicesLoading(false);
  };

  const chooseVoice = (voice) => {
    patchPrefs({
      voiceIndex: voice.native ? voice.index : null,
      voiceURI: voice.native ? null : voice.uri,
      voiceName: voice.name,
    });
    previewVoice(voice);
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingAnon, setLoadingAnon] = useState(false);
  const importRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('repite_default_mode', 'es-ar');
  }, []);

  const chooseTheme = (pref) => {
    setThemePref(pref);
    setThemePrefState(pref);
    toast.show(`المظهر: ${pref === 'system' ? 'حسب النظام' : pref === 'dark' ? 'داكن' : 'فاتح'}`);
  };

  const handleQuickAnonSync = async () => {
    setLoadingAnon(true);
    try {
      await loginAnonymously();
      toast.show('تم تفعيل المزامنة السحابية ☁️', 'success');
    } catch {
      toast.show('تعذر التفعيل: ' + e.message, 'error');
    } finally {
      setLoadingAnon(false);
    }
  };

  const handleLogin = async () => {
    if (!email.trim()) return toast.show('أدخل البريد الإلكتروني', 'error');
    if (!password.trim() || password.trim().length < 6) return toast.show('كلمة المرور 6 أحرف على الأقل', 'error');
    try {
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
      toast.show('تم تسجيل الدخول والمزامنة ☁️', 'success');
    } catch {
      toast.show('خطأ في تسجيل الدخول: ' + e.message, 'error');
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) return toast.show('اكتب بريدك أولاً لإرسال رابط إعادة التعيين', 'error');
    try {
      await resetPassword(email.trim());
      toast.show('تم إرسال رابط إعادة التعيين إلى بريدك', 'success');
    } catch {
      toast.show('تعذر الإرسال: ' + (e.message || e), 'error');
    }
  };

  const handleApiKeyChange = (e) => {
    const val = e.target.value;
    setApiKey(val);
    localStorage.setItem('repite_groq_api_key', val);
    localStorage.setItem('repite_gemini_api_key', val);
  };

  const handleExportAll = () => {
    try {
      const decks = localStorage.getItem('repite_custom_decks');
      if (!decks || decks === '[]') return toast.show('لا توجد مجموعات لتصديرها', 'error');
      const payload = {
        exportedAt: new Date().toISOString(),
        appVersion: __APP_VERSION__,
        decks: JSON.parse(decks),
        progress: exportSrs(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `repite_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.show('تم تصدير النسخة الاحتياطية مع التقدم', 'success');
    } catch {
      toast.show('خطأ في التصدير: ' + e.message, 'error');
    }
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        const decks = Array.isArray(data) ? data : data.decks;
        if (Array.isArray(decks)) {
          const saved = JSON.parse(localStorage.getItem('repite_custom_decks') || '[]');
          const byKey = new Map(saved.map((d) => [d.id || d.title?.['ar-SA'], d]));
          decks.forEach((d) => {
            if (!d || !d.title) return;
            byKey.set(d.id || d.title?.['ar-SA'], d);
          });
          localStorage.setItem('repite_custom_decks', JSON.stringify([...byKey.values()]));
          window.dispatchEvent(new Event('repite_decks_updated'));
        }
        if (data.progress) importSrs(data.progress);
        toast.show('تم استيراد النسخة الاحتياطية', 'success');
      } catch {
        toast.show('ملف غير صالح', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleFullSync = async () => {
    if (!user) return toast.show('سجّل الدخول أولاً', 'error');
    try {
      await forceSync();
      toast.show('تمت المزامنة الشاملة ☁️', 'success');
    } catch {
      toast.show('خطأ أثناء المزامنة: ' + e.message, 'error');
    }
  };

  const handleManualDeduplication = async () => {
    const ok = await confirm({
      title: 'إزالة المكررات',
      body: 'سيتم فحص جميع المجموعات وحذف البطاقات المكررة. لا يمكن التراجع.',
      confirmLabel: 'ابدأ الفحص',
    });
    if (!ok) return;
    try {
      let removedCount = 0;
      const customDecks = JSON.parse(localStorage.getItem('repite_custom_decks') || '[]');
      const cleanedDecks = customDecks.map((deck) => {
        const seen = new Set();
        const next = [];
        (deck.sentences || []).forEach((s) => {
          const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
          if (!key) return;
          if (seen.has(key)) removedCount += 1;
          else {
            seen.add(key);
            next.push(s);
          }
        });
        return { ...deck, sentences: next };
      });
      localStorage.setItem('repite_custom_decks', JSON.stringify(cleanedDecks));

      const dailyRaw = localStorage.getItem('repite_custom_daily_sentences');
      if (dailyRaw) {
        const daily = JSON.parse(dailyRaw);
        const seen = new Set();
        const clean = [];
        daily.forEach((s) => {
          const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
          if (!key) return;
          if (seen.has(key)) removedCount += 1;
          else {
            seen.add(key);
            clean.push(s);
          }
        });
        localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(clean));
      }

      window.dispatchEvent(new Event('repite_decks_updated'));
      if (user) await forceSync();
      toast.show(`تم حذف ${removedCount} عنصر مكرر`, 'success');
    } catch {
      toast.show('خطأ: ' + e.message, 'error');
    }
  };

  const handleResetData = async () => {
    const ok = await confirm({
      title: 'مسح جميع البيانات',
      body: 'سيتم حذف كل المجموعات والتقدم من هذا الجهاز نهائيًا. لا يمكن التراجع.',
      danger: true,
      confirmLabel: 'مسح نهائي',
    });
    if (!ok) return;
    ['repite_custom_decks', 'repite_favorites', 'repite_srs_v1', 'repite_saved_custom_words', 'repite_custom_daily_sentences']
      .forEach((k) => localStorage.removeItem(k));
    toast.show('تم مسح البيانات، سيتم إعادة التشغيل');
    setTimeout(() => window.location.reload(), 700);
  };

  const metrics = getMetrics();

  return (
    <div className="rc-screen" style={{ paddingBottom: 40 }}>
      {showReviewPreview && (
        <ReviewVideo review={reviewByClip('7710295362967276814')} onClose={() => setShowReviewPreview(false)} />
      )}
      <TopBar title="الإعدادات" sub="المظهر والصوت والبيانات" onBack={() => navigate(-1)} />

      <div className="rc-wrap" style={{ paddingTop: 6 }}>
        {/* ---------------- appearance ---------------- */}
        <Group title="المظهر">
          <div style={{ padding: '14px 14px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
                <Moon size={18} />
              </div>
              <div className="rc-row__main">
                <div className="rc-row__title">وضع العرض</div>
                <div className="rc-row__sub">يتبع النظام أو اختر يدويًا</div>
              </div>
            </div>
            <div className="rc-seg">
              {[
                { id: 'system', label: 'النظام', icon: <Monitor size={15} /> },
                { id: 'light', label: 'فاتح', icon: <Sun size={15} /> },
                { id: 'dark', label: 'داكن', icon: <Moon size={15} /> },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`rc-seg__item${themePref === opt.id ? ' is-active' : ''}`}
                  onClick={() => chooseTheme(opt.id)}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  {opt.icon} {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: '2px 14px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
                <Palette size={18} />
              </div>
              <div className="rc-row__main">
                <div className="rc-row__title">لون التطبيق</div>
                <div className="rc-row__sub">اختر اللون الذي يريحك — يُطبّق فورًا</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {ACCENTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAccent(opt.id);
                    setAccentState(opt.id);
                    toast.show(`اللون: ${opt.label}`);
                  }}
                  style={{
                    flex: 1,
                    padding: '10px 6px',
                    borderRadius: 'var(--r-sm)',
                    border: `2px solid ${accent === opt.id ? 'var(--brand)' : 'var(--line)'}`,
                    background: 'var(--surface)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: opt.dot,
                      boxShadow: accent === opt.id ? '0 0 0 3px var(--brand-ring)' : 'none',
                    }}
                  />
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-2)' }}>{opt.label}</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 14, marginBottom: 6, fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-2)' }}>
              خلفية الشاشة
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {BG_TINTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={`الخلفية ${opt.label}`}
                  onClick={() => {
                    setBgTint(opt.id);
                    setBgTintState(opt.id);
                    toast.show(`الخلفية: ${opt.label}`);
                  }}
                  style={{
                    flex: 1,
                    height: 40,
                    borderRadius: 'var(--r-sm)',
                    border: `2px solid ${bgTint === opt.id ? 'var(--brand)' : 'var(--line)'}`,
                    background: opt.dot,
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'inherit',
                    padding: 0,
                  }}
                >
                  {/* a surface pill keeps the label readable on any swatch colour */}
                  <span
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--ink)',
                      borderRadius: 6,
                      padding: '2px 6px',
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      lineHeight: 1.2,
                    }}
                  >
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 14, marginBottom: 6, fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-2)' }}>
              حجم الخط
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {FONT_SCALES.map((opt) => {
                const active = fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-font-scale={opt.id}
                    aria-pressed={active}
                    onClick={() => {
                      setFontScale(opt.id);
                      setFontScaleState(opt.id);
                      toast.show(`حجم الخط: ${opt.label}`);
                    }}
                    style={{
                      flex: 1,
                      height: 40,
                      borderRadius: 'var(--r-sm)',
                      border: `2px solid ${active ? 'var(--brand)' : 'var(--line)'}`,
                      background: active ? 'var(--brand-soft)' : 'var(--surface)',
                      color: active ? 'var(--brand-ink)' : 'var(--ink-2)',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      fontWeight: 800,
                      fontSize: `${0.66 + opt.scale * 0.12}rem`,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Group>
        {/* ---------------- video ---------------- */}
        <Group title="الفيديو">
          <div className="rc-row" style={{ cursor: 'default', alignItems: 'flex-start' }}>
            <div className="rc-row__main">
              <div className="rc-row__title">فيديو بعد الدرس</div>
              <div className="rc-row__sub">الفيديو المرتبط بالدرس يظهر بعد شاشة النتيجة</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                {[['auto', 'تلقائي'], ['button', 'زر فقط'], ['off', 'إغلاق']].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    data-video-after={id}
                    aria-pressed={videoAfter === id}
                    className={`rc-chip${videoAfter === id ? ' rc-chip--blue' : ''}`}
                    style={{ border: 0, cursor: 'pointer', padding: '6px 12px', fontWeight: 700 }}
                    onClick={() => {
                      setVideoAfterLesson(id);
                      setVideoAfterMode(id);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Group>
        {/* ---------------- study ---------------- */}
        <Group title="الدراسة">
          {/* direct preview of the lesson-1 visual review, no lesson needed */}
          <button
            type="button"
            className="rc-row"
            data-review-preview-btn="true"
            onClick={() => setShowReviewPreview(true)}
          >
            <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              <Play size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">مراجعة مرئية — الدرس 1 (من 24 وحدة)</div>
              <div className="rc-row__sub">شاهد فيديو «ليمونادة» مع الترجمة</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <div className="rc-row" style={{ cursor: 'default' }}>
            <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              <Target size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">الهدف اليومي</div>
              <div className="rc-row__sub">{metrics.reviewsToday} مراجعة اليوم من {goal}</div>
            </div>
          </div>
          <div style={{ padding: '0 14px 14px' }}>
            <div className="rc-scroll-x">
              {[10, 20, 30, 50].map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`rc-chip${goal === g ? ' rc-chip--brand' : ''}`}
                  style={{ height: 38, padding: '0 18px', fontSize: '0.85rem', cursor: 'pointer' }}
                  onClick={() => {
                    setGoal(g);
                    setGoalState(g);
                  }}
                >
                  {g} مراجعة
                </button>
              ))}
            </div>
          </div>

          <div className="rc-row" style={{ cursor: 'default' }}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Volume2 size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">تشغيل الصوت تلقائيًا</div>
              <div className="rc-row__sub">ينطق البطاقة عند ظهورها</div>
            </div>
            <Switch
              checked={autoplay}
              label="تشغيل الصوت تلقائيًا"
              onChange={() => {
                const next = !autoplay;
                setAutoplay(next);
                localStorage.setItem('repite_autoplay_tts', next ? '1' : '0');
              }}
            />
          </div>
        </Group>

        {/* ---------------- audio ---------------- */}
        <Group title="الصوت والنطق">
          <div style={{ padding: '14px 14px 6px' }}>
            <div className="rc-row-between" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="rc-row__icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber-ink)' }}>
                  <Volume2 size={18} />
                </div>
                <div>
                  <div className="rc-row__title">سرعة النطق</div>
                  <div className="rc-row__sub">تُطبّق على كل النصوص الإسبانية</div>
                </div>
              </div>
              <button
                type="button"
                className="rc-btn rc-btn--ghost rc-btn--sm"
                onClick={() => playTTS('Hola, ¿cómo estás? Repite conmigo.', 'es-ES', null, speechRate)}
              >
                <Play size={14} /> تجربة
              </button>
            </div>
            <div className="rc-seg" style={{ marginBottom: 14 }}>
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`rc-seg__item${Number(prefs.speed) === s ? ' is-active' : ''}`}
                  onClick={() => {
                    setPref('speed', s);
                    setSpeechRate(s);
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
            <div className="rc-seg">
              {PAUSES.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`rc-seg__item${Number(prefs.pauseMs) === p ? ' is-active' : ''}`}
                  onClick={() => {
                    setPref('pauseMs', p);
                    setPrefsState(getPrefs());
                  }}
                >
                  {PAUSE_LABELS[p] || `${p / 1000}ث`}
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="rc-row" onClick={openVoices}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Headphones size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">صوت النطق</div>
              <div className="rc-row__sub">{prefs.voiceName || 'افتراضي (حسب النظام)'}</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <div className="rc-row" style={{ cursor: 'default' }}>
            <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              {prefs.translationVisible ? <Eye size={18} /> : <EyeOff size={18} />}
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">إظهار الترجمة</div>
              <div className="rc-row__sub">عند الإخفاء تظهر الإسبانية فقط</div>
            </div>
            <Switch
              checked={prefs.translationVisible}
              label="إظهار الترجمة"
              onChange={() => {
                setPref('translationVisible', !prefs.translationVisible);
                setPrefsState(getPrefs());
              }}
            />
          </div>

          <div className="rc-row" style={{ cursor: 'default' }}>
            <div className="rc-row__icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber-ink)' }}>
              <Type size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">نص أكبر</div>
              <div className="rc-row__sub">لتسهيل القراءة على الشاشة</div>
            </div>
            <Switch
              checked={prefs.largeText}
              label="نص أكبر"
              onChange={() => {
                setPref('largeText', !prefs.largeText);
                setPrefsState(getPrefs());
              }}
            />
          </div>

          <button
            type="button"
            className="rc-row"
            onClick={() => {
              if (prefs.beginnerMode) {
                disableBeginnerMode();
                toast.show('تم إيقاف وضع المبتدئ');
              } else {
                enableBeginnerMode();
                toast.show('وضع المبتدئ: ترجمة + 0.75x + وقف 3 ثوان + نص أكبر', 'success');
              }
              setPrefsState(getPrefs());
            }}
          >
            <div
              className="rc-row__icon"
              style={{ background: prefs.beginnerMode ? 'var(--brand)' : 'var(--surface-2)', color: prefs.beginnerMode ? '#fff' : 'var(--ink-2)' }}
            >
              <Sparkles size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">وضع المبتدئ</div>
              <div className="rc-row__sub">إعداد جاهز بنقرة: ترجمة + سرعة بطيئة + وقف</div>
            </div>
            {prefs.beginnerMode && <Check size={18} style={{ color: 'var(--brand)' }} />}
          </button>

          <div className="rc-row" style={{ cursor: 'default' }}>
            <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <Bell size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">التذكير اليومي</div>
              <div className="rc-row__sub">تذكير لطيف بالمراجعة</div>
            </div>
            <Switch
              checked={notifications}
              label="التذكير اليومي"
              onChange={() => {
                const next = !notifications;
                setNotifications(next);
                localStorage.setItem('repite_notifications', next ? '1' : '0');
              }}
            />
          </div>
        </Group>

        {/* ---------------- account ---------------- */}
        <Group title="الحساب والمزامنة">
          {!user ? (
            <div style={{ padding: 14 }}>
              <p className="rc-sub" style={{ marginBottom: 12 }}>
                سجّل الدخول مرة واحدة ليُحفظ تقدمك ومجموعاتك سحابيًا وتتابع من الجوال والحاسوب.
              </p>
              <button
                type="button"
                className="rc-btn rc-btn--primary rc-btn--block"
                onClick={handleQuickAnonSync}
                disabled={loadingAnon}
                style={{ marginBottom: 14 }}
              >
                {loadingAnon ? 'جاري التفعيل…' : 'تفعيل المزامنة بنقرة واحدة'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0 12px' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
                <span className="rc-sub" style={{ fontSize: '0.75rem' }}>
                  أو بالبريد الإلكتروني
                </span>
                <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              </div>

              <input
                className="rc-input rc-es"
                type="email"
                placeholder="البريد الإلكتروني"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <input
                className="rc-input"
                type="password"
                placeholder="كلمة المرور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ marginBottom: 10 }}
              />
              <button type="button" className="rc-btn rc-btn--soft rc-btn--block" onClick={handleLogin}>
                دخول / إنشاء حساب
              </button>
              <button
                type="button"
                className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block"
                style={{ marginTop: 6 }}
                onClick={handleResetPassword}
              >
                نسيت كلمة المرور؟
              </button>
            </div>
          ) : (
            <div style={{ padding: 14 }}>
              <div
                className="rc-card rc-card--tint"
                style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, padding: 12 }}
              >
                <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
                  <Check size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="rc-row__title" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user.isAnonymous || !user.email ? 'حساب ضيف (جهازك فقط)' : user.email}
                  </div>
                  <div className="rc-row__sub">
                    {syncStatus}
                    {lastSync ? ` · ${lastSync.toLocaleTimeString('ar-SA')}` : ''}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="rc-btn rc-btn--soft rc-btn--sm" style={{ flex: 1 }} onClick={forceSync}>
                  <Cloud size={15} /> مزامنة الآن
                </button>
                <button type="button" className="rc-btn rc-btn--danger rc-btn--sm" style={{ flex: 1 }} onClick={logout}>
                  <LogOut size={15} /> خروج
                </button>
              </div>

              {/* progress sync — separate from the decks/verbs sync above */}
              <div
                data-progress-sync={progressState}
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--surface-2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>تقدّم الدروس والمراجعة</div>
                  <div className="rc-sub" style={{ fontSize: '0.74rem' }}>
                    {progressState === 'pushing'
                      ? 'جارٍ رفع تقدّمك…'
                      : progressState === 'pulling'
                        ? 'جارٍ استرجاع تقدّمك…'
                        : progressState === 'offline'
                          ? 'بلا اتصال — سيُزامن عند عودة الشبكة'
                          : progressLastSync
                            ? `آخر مزامنة ${progressLastSync.toLocaleTimeString('ar-SA')}`
                            : 'متزامن مع السحابة'}
                  </div>
                </div>
                <button
                  type="button"
                  className="rc-btn rc-btn--ghost rc-btn--sm"
                  onClick={async () => {
                    await pullProgressNow();
                    await pushProgressNow();
                    toast.show('تمت مزامنة التقدم ☁️', 'success');
                  }}
                >
                  تحديث
                </button>
              </div>
            </div>
          )}
        </Group>

        {/* ---------------- data ---------------- */}
        <Group title="البيانات">
          <button type="button" className="rc-row" onClick={handleExportAll}>
            <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              <Download size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">تصدير نسخة احتياطية</div>
              <div className="rc-row__sub">المجموعات + التقدم في ملف واحد</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <button type="button" className="rc-row" onClick={() => importRef.current?.click()}>
            <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <UploadCloud size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">استيراد نسخة احتياطية</div>
              <div className="rc-row__sub">استعادة المجموعات والتقدم</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <button type="button" className="rc-row" onClick={handleFullSync}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Cloud size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">مزامنة شاملة</div>
              <div className="rc-row__sub">رفع ومزامنة كل المجموعات</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <button type="button" className="rc-row" onClick={handleManualDeduplication}>
            <div className="rc-row__icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber-ink)' }}>
              <Wrench size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">إزالة المكررات</div>
              <div className="rc-row__sub">تنظيف تلقائي للبطاقات المكررة</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <button type="button" className="rc-row" onClick={() => setShowDuplicatesModal(true)}>
            <div className="rc-row__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <Search size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">فحص الكلمات المكررة</div>
              <div className="rc-row__sub">مراجعة يدوية قبل الحذف</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>

          <button
            type="button"
            className="rc-row"
            onClick={() => {
              const count = unhideAllTemporarilyHidden();
              toast.show(count > 0 ? `تمت استعادة ${count} كلمة مخفية` : 'لا توجد كلمات مخفية', count > 0 ? 'success' : 'info');
            }}
          >
            <div className="rc-row__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <RotateCcw size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">استعادة الكلمات المخفية</div>
              <div className="rc-row__sub">إرجاع كل ما أخفيته مؤقتًا</div>
            </div>
            <ChevronLeft size={18} className="rc-row__chev" />
          </button>
        </Group>

        {/* ---------------- advanced ---------------- */}
        <Group title="متقدّم">
          <div style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div className="rc-row__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
                <KeyRound size={18} />
              </div>
              <div className="rc-row__main">
                <div className="rc-row__title">مفتاح Groq API</div>
                <div className="rc-row__sub">لتقييم النطق والأمثلة المولّدة</div>
              </div>
            </div>
            <input
              className="rc-input rc-es"
              type="password"
              placeholder="gsk_..."
              value={apiKey}
              onChange={handleApiKeyChange}
              style={{ direction: 'ltr' }}
            />
            <p className="rc-sub" style={{ marginTop: 8, fontSize: '0.75rem' }}>
              احصل على مفتاح مجاني من console.groq.com — يُحفظ على جهازك فقط.
            </p>
          </div>
        </Group>

        {/* ---------------- danger ---------------- */}
        <Group title="منطقة الخطر">
          <button type="button" className="rc-row rc-row--danger" onClick={handleResetData}>
            <div className="rc-row__icon" style={{ background: 'var(--red-soft)', color: 'var(--red-ink)' }}>
              <Trash2 size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">مسح جميع البيانات</div>
              <div className="rc-row__sub">المجموعات والتقدم على هذا الجهاز</div>
            </div>
          </button>
        </Group>

        <div style={{ textAlign: 'center', margin: '22px 0 10px' }}>
          <span className="rc-chip">Repite Conmigo · الإصدار {__APP_VERSION__}</span>
        </div>
      </div>

      <input type="file" ref={importRef} style={{ display: 'none' }} accept=".json" onChange={handleImportFile} />

      {/* ---------------- voice picker ---------------- */}
      <Sheet open={showVoices} onClose={() => setShowVoices(false)} title="صوت النطق" desc="أصوات إسبانية مثبتة على جهازك">
        {voicesLoading ? (
          <div style={{ padding: 20, textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 8px' }} />
            <span className="rc-sub">جاري قراءة الأصوات…</span>
          </div>
        ) : voices.length === 0 ? (
          <div className="rc-card rc-card--tint" style={{ textAlign: 'center', marginBottom: 12 }}>
            <div className="rc-h3" style={{ marginBottom: 4 }}>
              لا توجد أصوات إسبانية
            </div>
            <div className="rc-sub">ثبّت حزمة الصوت الإسباني من إعدادات النظام ← تحويل النص إلى كلام.</div>
          </div>
        ) : (
          <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
            {voices.map((v) => {
              const selected =
                (v.native && prefs.voiceIndex === v.index) || (!v.native && prefs.voiceURI === v.uri);
              return (
                <button key={v.id} type="button" className="rc-row" onClick={() => chooseVoice(v)}>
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
          <Play size={17} /> تجربة: «Hola, bienvenido a Repite Conmigo.»
        </button>
      </Sheet>
      <WordDuplicatesModal isOpen={showDuplicatesModal} onClose={() => setShowDuplicatesModal(false)} />
    </div>
  );
};












