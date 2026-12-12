/* =========================================================================
   AuthGate.jsx — first-open sign-in.

   Email + password (with account creation), password reset, magic link and
   Google. The learner may also continue offline: the device keeps working and
   sync starts the moment they sign in.
   ========================================================================= */

import React, { useState } from 'react';
import { Mail, Lock, LogIn, Send, WifiOff } from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  signInWithEmailLink,
} from 'firebase/auth';
import { auth, FIREBASE_CONFIG } from '../logic/firebase';
import Mascot from '../ui/Mascot';

const ACTION_CODE_SETTINGS = {
  url: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}#/` : 'https://repite-conmigo.web.app/',
  handleCodeInApp: true,
};

const GoogleMark = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.7 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.3 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.7c-.3 2.1-1.7 5.2-4.9 7.3l7.6 5.9c4.5-4.2 7.1-10.3 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.9l-7.6-5.9c-2.1 1.4-4.9 2.4-8.3 2.4-6.3 0-11.7-3.8-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);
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
    case 'auth/popup-blocked':
      return 'المتصفح منع نافذة Google — سنعيد المحاولة بطريقة أخرى.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'تسجيل Google لا يعمل داخل التطبيق — استخدم البريد أو افتح النسخة في المتصفح.';
    case 'auth/cancelled-popup-request':
      return 'أُلغيت محاولة الدخول السابقة.';
    case 'auth/web-storage-unsupported':
      return 'المتصفح يمنع التخزين — فعّل الكوكيز أو استخدم المتصفح العادي.';
    case 'auth/internal-error':
      return 'خطأ داخلي من خدمة الدخول — أعد المحاولة، وإن تكرر افتح التطبيق في المتصفح.';
    case 'auth/invalid-api-key':
      return 'إعدادات المشروع لا تطابق هذا البناء (apiKey) — أبلغ المطوّر.';
    default:
      return 'تعذّر إتمام العملية. حاول مرة أخرى.';
  }
};

export default function AuthGate({ onSkip }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [showDiag, setShowDiag] = useState(false);
  const [needsReset, setNeedsReset] = useState(false);
  const [diagnosis, setDiagnosis] = useState('—');

  const BUILD_TAG = 'login-v4';

  /* one request to the Auth service: the usual reason a phone cannot sign in is
     that it cannot reach Google at all */
  const runDiagnosis = async () => {
    setDiagnosis('جارٍ الاختبار…');
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${FIREBASE_CONFIG.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ providerId: 'google.com', continueUri: 'http://localhost' }),
        }
      );
      setDiagnosis(res.ok ? 'reachable' : `HTTP ${res.status}`);
    } catch (e) {
      setDiagnosis(`unreachable: ${String(e?.message || e).slice(0, 40)}`);
    }
  };

  /* finish a magic link, and pick up the result of a Google redirect (the path
     used where popups are unavailable, e.g. the Android shell) */
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (isSignInWithEmailLink(auth, window.location.href)) {
          let savedEmail = '';
          try {
            savedEmail = window.localStorage.getItem('repite_email_for_signin') || '';
          } catch {}
          const targetEmail = savedEmail || window.prompt('أكّد بريدك الإلكتروني لإكمال الدخول:') || '';
          if (!targetEmail) return;
          setBusy('magic');
          await signInWithEmailLink(auth, targetEmail, window.location.href);
          window.history.replaceState({}, document.title, `${window.location.pathname}#/`);
          if (!cancelled) setNotice('تم الدخول من رابط البريد ✓');
        } else {
          /* silent: most boots have no pending redirect, and some WebViews throw
             here even when nothing is pending — never show that to the learner */
          try {
            const result = await getRedirectResult(auth);
            if (result?.user && !cancelled) setNotice('تم الدخول عبر Google ✓');
          } catch {
            /* ignore */
          }
        }
      } catch (e) {
        if (!cancelled) {
          setError(errorAr(e?.code || ''));
          setErrorCode(e?.code || '');
        }
      } finally {
        if (!cancelled) setBusy('');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (label, fn) => {
    setError('');
    setErrorCode('');
    setNotice('');
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      const code = e?.code || '';
      setError(errorAr(code));
      setErrorCode(code || e?.message || '');
      /* the address exists but this password is not its own: offer to set one */
      setNeedsReset(code === 'auth/invalid-credential' || code === 'auth/wrong-password');
      /* failures are rare enough that the reachability probe is worth it: the
         panel then shows whether the phone can talk to Google at all */
      setShowDiag(true);
      runDiagnosis();
    } finally {
      setBusy('');
    }
  };

  /* One button: try to sign in, and if the account does not exist yet, create it
     with the same password. The learner never has to know which case they are. */
  const submit = (e) => {
    e.preventDefault();
    const mail = email.trim();
    /* our own Arabic validation — the browser's native bubble is English and
       blocks the form before this handler can explain anything */
    if (!mail) {
      setError('اكتب بريدك الإلكتروني أولًا.');
      setErrorCode('client/empty-email');
      document.getElementById('auth-email')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
      setError('صيغة البريد غير صحيحة — مثال: name@gmail.com');
      setErrorCode('client/invalid-email');
      document.getElementById('auth-email')?.focus();
      return;
    }
    if (!password) {
      setError('اكتب كلمة المرور (6 أحرف على الأقل).');
      setErrorCode('client/empty-password');
      document.getElementById('auth-password')?.focus();
      return;
    }
    if (password.length < 6) {
      setError('كلمة المرور قصيرة — 6 أحرف على الأقل.');
      setErrorCode('client/weak-password');
      document.getElementById('auth-password')?.focus();
      return;
    }
    run('submit', async () => {
      try {
        await signInWithEmailAndPassword(auth, mail, password);
      } catch (e) {
        const code = e?.code || '';
        /* first visit with this address → create the account on the spot */
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
          try {
            await createUserWithEmailAndPassword(auth, mail, password);
            return;
          } catch (createErr) {
            if (createErr?.code === 'auth/email-already-in-use') throw e; // wrong password
            throw createErr;
          }
        }
        throw e;
      }
    });
  };

  const isNativeShell = () => {
    try {
      return Boolean(window.Capacitor?.isNativePlatform?.());
    } catch {
      return false;
    }
  };

  /* Native Google: the Android SDK opens Google in a Custom Tab (no WebView
     restriction) and returns an idToken we exchange for a Firebase session. */
  const nativeGoogle = async () => {
    const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
    const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
    const idToken = result?.credential?.idToken;
    if (!idToken) throw new Error('auth/no-id-token');
    const { signInWithCredential } = await import('firebase/auth');
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  };

  const google = () =>
    run('google', async () => {
      if (isNativeShell()) {
        try {
          await nativeGoogle();
          return;
        } catch (e) {
          const msg = String(e?.message || e || '');
          if (/DEVELOPER_ERROR|10:|12500|ApiException: 10/i.test(msg)) {
            setError(
              'Google رفض بصمة التطبيق. أضف بصمة SHA-1 في Firebase Console لتطبيق com.repite.conmigo ثم أعد تنزيل google-services.json.'
            );
            setErrorCode(`native-google-sha1: ${msg.slice(0, 160)}`);
            return;
          }
          if (/no-id-token|not implemented|unimplemented|plugin/i.test(msg)) {
            setError('دخول Google يحتاج إضافة ملف google-services.json إلى المشروع ثم إعادة البناء.');
            setErrorCode(`native-google: ${msg.slice(0, 200)}`);
            return;
          }
          throw e;
        }
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        const code = e?.code || '';
        const popupProblem =
          code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/cancelled-popup-request' ||
          code === 'auth/argument-error' ||
          code === 'auth/internal-error' ||
          /popup|iframe|disallowed_useragent|window\.open/i.test(e?.message || '');
        if (!popupProblem) throw e;
        /* WebViews (the Android/Capacitor shell) cannot host the popup, so fall
           back to a full-page redirect; the result is read on the next boot */
        await signInWithRedirect(auth, provider);
      }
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
      setNeedsReset(false);
      setNotice('أرسلنا رابطًا إلى بريدك — افتحه وعيّن كلمة مرور، ثم سجّل الدخول بها هنا.');
    });

  return (
    <div className="rc-screen" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="rc-wrap" data-auth-build="v5-google" style={{ paddingTop: 28, maxWidth: 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <Mascot mood="idle" size={64} />
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>أهلاً بك في Repite Conmigo</div>
            <div className="rc-sub" style={{ fontSize: '0.8rem' }}>
              سجّل الدخول مرة واحدة ليتابع تقدمك على الجوال والحاسوب والجهاز اللوحي.
            </div>
          </div>
        </div>

        <form className="rc-card" onSubmit={submit} noValidate style={{ padding: 16 }}>
          {/* one path: sign in, or create the account on the first attempt */}
          <div
            className="rc-sub"
            style={{ fontSize: '0.76rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <LogIn size={14} />
            لديك حساب؟ اكتب بريدك وكلمة المرور. ليس لديك حساب؟ سيُنشأ تلقائيًا بنفس الخطوة.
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
              enterKeyHint="next"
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
              autoComplete="current-password"
              dir="ltr"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              enterKeyHint="go"
              style={{ flex: 1 }}
            />
          </div>

          <button type="submit" className="rc-btn rc-btn--primary rc-btn--block" disabled={Boolean(busy)}>
            {busy === 'submit' ? 'جارٍ…' : 'تسجيل الدخول / إنشاء حساب'}
          </button>

          {error && (
            <div role="alert" data-auth-error={errorCode} style={{ marginTop: 10, color: 'var(--red-ink)' }}>
              <div className="rc-sub" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{error}</div>
              {errorCode && (
                <div
                  className="rc-sub"
                  dir="ltr"
                  style={{ fontSize: '0.66rem', opacity: 0.75, fontFamily: 'var(--font-es)' }}
                >
                  {errorCode}
                </div>
              )}
              {needsReset && (
                <>
                  <button
                    type="button"
                    data-reset-password="true"
                    className="rc-btn rc-btn--soft rc-btn--sm rc-btn--block"
                    style={{ marginTop: 8 }}
                    onClick={reset}
                    disabled={!email.includes('@')}
                  >
                    أرسل رابط تعيين كلمة المرور إلى بريدي
                  </button>
                  <button
                    type="button"
                    data-use-alias="true"
                    className="rc-btn rc-btn--ghost rc-btn--sm rc-btn--block"
                    style={{ marginTop: 6 }}
                    onClick={() => {
                      /* a Gmail alias still lands in the same inbox, but Firebase
                         sees a brand-new address → account created instantly */
                      const [local, domain] = email.trim().split('@');
                      if (!local || !domain) return;
                      const alias = `${local.split('+')[0]}+repite@${domain}`;
                      setEmail(alias);
                      setError('');
                      setErrorCode('');
                      setNeedsReset(false);
                      setNotice(`استخدمنا ${alias} — اضغط «تسجيل الدخول / إنشاء حساب» وسيُنشأ فورًا. رسائل هذا البريد تصلك في نفس صندوقك.`);
                    }}
                  >
                    لم يصل الرابط؟ أنشئ بحيلة +repite على نفس البريد
                  </button>
                </>
              )}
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
          data-google-signin="true"
          className="rc-btn rc-btn--block"
          style={{
            marginBottom: 8,
            background: 'var(--surface)',
            color: 'var(--ink)',
            border: '1px solid var(--line-2)',
            fontWeight: 800,
            gap: 10,
          }}
          onClick={google}
          disabled={Boolean(busy)}
        >
          <GoogleMark size={18} /> الدخول بحساب Google (Gmail)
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

        {/* self-diagnosis: the learner can read or copy this when sign-in fails */}
        <button
          type="button"
          className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block"
          style={{ marginTop: 16, color: 'var(--ink-3)', fontSize: '0.72rem' }}
          onClick={() => setShowDiag((v) => !v)}
        >
          {showDiag ? 'إخفاء التشخيص' : 'لماذا لا يدخل؟ اعرض التشخيص'}
        </button>
        {showDiag && (
          <div
            className="rc-card"
            data-auth-diag="true"
            style={{ marginTop: 8, padding: 12, textAlign: 'left', direction: 'ltr' }}
          >
            <div className="rc-sub" style={{ fontSize: '0.7rem', lineHeight: 1.7, fontFamily: 'var(--font-es)' }}>
              build: {BUILD_TAG}
              <br />
              project: {auth?.config?.projectId || '—'} · domain: {auth?.config?.authDomain || '—'}
              <br />
              online: {String(typeof navigator !== 'undefined' ? navigator.onLine : '?')} · native: {String(isNativeShell())}
              <br />
              last: {errorCode || '—'} · firebase: {diagnosis}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" style={{ flex: 1 }} onClick={runDiagnosis}>
                اختبر الاتصال
              </button>
              <button
                type="button"
                className="rc-btn rc-btn--ghost rc-btn--sm"
                style={{ flex: 1 }}
                onClick={async () => {
                  const text = [
                    `build=${BUILD_TAG}`,
                    `domain=${auth?.config?.authDomain || '—'}`,
                    `online=${typeof navigator !== 'undefined' ? navigator.onLine : '?'}`,
                    `native=${isNativeShell()}`,
                    `last=${errorCode || '—'}`,
                    `firebase=${diagnosis}`,
                  ].join(' | ');
                  try {
                    await navigator.clipboard.writeText(text);
                    setNotice('نُسخ التشخيص — أرسله للمطوّر.');
                  } catch {
                    setNotice(text);
                  }
                }}
              >
                نسخ التشخيص
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


























