/* =========================================================================
   AuthGate.jsx — first-open sign-in.

   Email + password (with account creation), password reset, magic link and
   Google. The learner may also continue offline: the device keeps working and
   sync starts the moment they sign in.
   ========================================================================= */

import React, { useState } from 'react';
import { Mail, Lock, LogIn, UserPlus, Send, Globe, WifiOff } from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth } from '../logic/firebase';
import Mascot from '../ui/Mascot';

const ACTION_CODE_SETTINGS = {
  url: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}#/` : 'https://repite-conmigo.web.app/',
  handleCodeInApp: true,
};

const errorAr = (code) => {
  switch (code) {
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/missing-password':
      return 'أدخل كلمة المرور.';
    case 'auth/weak-password':
      return 'كلمة المرور يجب أن تكون 6 أحرف أو أكثر.';
    case 'auth/email-already-in-use':
      return 'هذا البريد مسجّل مسبقًا — سجّل الدخول بكلمة المرور.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'البريد أو كلمة المرور غير صحيحة.';
    case 'auth/too-many-requests':
      return 'محاولات كثيرة — انتظر دقيقة ثم أعد المحاولة.';
    case 'auth/popup-closed-by-user':
      return 'أُغلقت نافذة Google قبل الإكمال.';
    case 'auth/operation-not-allowed':
      return 'هذه الطريقة غير مُفعّلة في المشروع — فعّل المزوّد من Firebase Console.';
    case 'auth/unauthorized-domain':
      return 'النطاق الحالي غير مصرّح به في Firebase (أضِفه في Authentication → Settings).';
    case 'auth/network-request-failed':
      return 'لا يوجد اتصال — يمكنك المتابعة بدون حساب والتحويل لاحقًا.';
    default:
      return 'تعذّر إتمام العملية. حاول مرة أخرى.';
  }
};

export default function AuthGate({ onSkip }) {
  const [mode, setMode] = useState('signin'); // signin | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const run = async (label, fn) => {
    setError('');
    setNotice('');
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      setError(errorAr(e?.code || ''));
    } finally {
      setBusy('');
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run('submit', async () => {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    });
  };

  const google = () =>
    run('google', async () => {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    });

  const magic = () =>
    run('magic', async () => {
      await sendSignInLinkToEmail(auth, email.trim(), ACTION_CODE_SETTINGS);
      try {
        window.localStorage.setItem('repite_email_for_signin', email.trim());
      } catch {}
      setNotice('أرسلنا رابط دخول إلى بريدك — افتحه من أي جهاز لإكمال الدخول.');
    });

  const reset = () =>
    run('reset', async () => {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice('أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك.');
    });

  return (
    <div className="rc-screen" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="rc-wrap" style={{ paddingTop: 28, maxWidth: 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <Mascot mood="idle" size={64} />
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>أهلاً بك في Repite Conmigo</div>
            <div className="rc-sub" style={{ fontSize: '0.8rem' }}>
              سجّل الدخول مرة واحدة ليتابع تقدمك على الجوال والحاسوب والجهاز اللوحي.
            </div>
          </div>
        </div>

        <form className="rc-card" onSubmit={submit} style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <button
              type="button"
              className={`rc-btn rc-btn--sm ${mode === 'signin' ? 'rc-btn--primary' : 'rc-btn--ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setMode('signin')}
            >
              <LogIn size={15} /> دخول
            </button>
            <button
              type="button"
              className={`rc-btn rc-btn--sm ${mode === 'signup' ? 'rc-btn--primary' : 'rc-btn--ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setMode('signup')}
            >
              <UserPlus size={15} /> حساب جديد
            </button>
          </div>

          <label htmlFor="auth-email" className="rc-sub" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
            البريد الإلكتروني
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 12px' }}>
            <Mail size={16} style={{ color: 'var(--ink-3)' }} />
            <input
              id="auth-email"
              className="rc-input rc-es"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              dir="ltr"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ flex: 1 }}
            />
          </div>

          <label htmlFor="auth-password" className="rc-sub" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
            كلمة المرور
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 14px' }}>
            <Lock size={16} style={{ color: 'var(--ink-3)' }} />
            <input
              id="auth-password"
              className="rc-input rc-es"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              dir="ltr"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              style={{ flex: 1 }}
            />
          </div>

          <button type="submit" className="rc-btn rc-btn--primary rc-btn--block" disabled={Boolean(busy)}>
            {busy === 'submit' ? 'جارٍ…' : mode === 'signup' ? 'إنشاء الحساب' : 'تسجيل الدخول'}
          </button>

          {error && (
            <div role="alert" className="rc-sub" style={{ marginTop: 10, color: 'var(--red-ink)', fontSize: '0.78rem' }}>
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rc-sub" style={{ marginTop: 10, color: 'var(--brand-ink)', fontSize: '0.78rem' }}>
              {notice}
            </div>
          )}
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 12px' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
          <span className="rc-sub" style={{ fontSize: '0.72rem' }}>أو</span>
          <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
        </div>

        <button
          type="button"
          className="rc-btn rc-btn--ghost rc-btn--block"
          style={{ marginBottom: 8 }}
          onClick={google}
          disabled={Boolean(busy)}
        >
          <Globe size={16} /> المتابعة بحساب Google
        </button>
        <button
          type="button"
          className="rc-btn rc-btn--ghost rc-btn--block"
          style={{ marginBottom: 8 }}
          onClick={magic}
          disabled={Boolean(busy) || !email.includes('@')}
        >
          <Send size={16} /> رابط دخول على بريدي (بدون كلمة مرور)
        </button>
        <button type="button" className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block" onClick={reset} disabled={!email.includes('@')}>
          نسيت كلمة المرور؟
        </button>

        <button
          type="button"
          className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block"
          style={{ marginTop: 18, color: 'var(--ink-2)' }}
          onClick={onSkip}
        >
          <WifiOff size={14} /> المتابعة بدون حساب (تقدم محلي فقط)
        </button>
        <div className="rc-sub" style={{ fontSize: '0.7rem', textAlign: 'center', marginTop: 6 }}>
          بدون حساب يبقى التقدم على هذا الجهاز فقط — يمكنك ربط الحساب لاحقًا من الإعدادات.
        </div>
      </div>
    </div>
  );
}

