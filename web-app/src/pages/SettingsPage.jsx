import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Moon,
  Sun,
  Monitor,
  Volume2,
  Play,
  Cloud,
  LogOut,
  Target,
  Download,
  UploadCloud,
  Database,
  Wrench,
  Search,
  RotateCcw,
  KeyRound,
  Trash2,
  ChevronLeft,
  Check,
  Bell,
} from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';
import { useSync } from '../logic/useSync';
import { unhideAllTemporarilyHidden } from '../logic/storage';
import { WordDuplicatesModal } from '../components/WordDuplicatesModal';
import { getStoredSpeechRate, setStoredSpeechRate, playTTS } from '../logic/speech';
import { DEFAULT_GROQ_KEY } from '../logic/pronunciationEvaluator';
import { getThemePref, setThemePref } from '../logic/theme';
import { getGoal, setGoal, exportSrs, importSrs, getMetrics } from '../logic/srs';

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

  const [themePref, setThemePrefState] = useState(() => getThemePref());
  const [speechRate, setSpeechRate] = useState(() => getStoredSpeechRate());
  const [goal, setGoalState] = useState(() => getGoal());
  const [autoplay, setAutoplay] = useState(() => {
    try {
      return localStorage.getItem('repite_autoplay_tts') !== '0';
    } catch (e) {
      return true;
    }
  });
  const [notifications, setNotifications] = useState(() => {
    try {
      return localStorage.getItem('repite_notifications') !== '0';
    } catch (e) {
      return true;
    }
  });
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem('repite_groq_api_key') || localStorage.getItem('repite_gemini_api_key') || DEFAULT_GROQ_KEY
  );
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false);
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
    } catch (e) {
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
    } catch (e) {
      toast.show('خطأ في تسجيل الدخول: ' + e.message, 'error');
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) return toast.show('اكتب بريدك أولاً لإرسال رابط إعادة التعيين', 'error');
    try {
      await resetPassword(email.trim());
      toast.show('تم إرسال رابط إعادة التعيين إلى بريدك', 'success');
    } catch (e) {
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
    } catch (e) {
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
      } catch (err) {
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
    } catch (e) {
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
    } catch (e) {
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
        </Group>

        {/* ---------------- study ---------------- */}
        <Group title="الدراسة">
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
            <div className="rc-seg">
              {[
                { r: 0.7, l: '0.7x' },
                { r: 1.0, l: '1.0x' },
                { r: 1.3, l: '1.3x' },
              ].map(({ r, l }) => (
                <button
                  key={r}
                  type="button"
                  className={`rc-seg__item${speechRate === r ? ' is-active' : ''}`}
                  onClick={() => {
                    setSpeechRate(r);
                    setStoredSpeechRate(r);
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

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
      <WordDuplicatesModal isOpen={showDuplicatesModal} onClose={() => setShowDuplicatesModal(false)} />
    </div>
  );
};
