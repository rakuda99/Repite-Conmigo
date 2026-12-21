import React, { Suspense, lazy, useEffect, useState } from 'react';
import { HashRouter, Routes, Route, NavLink, Outlet, Navigate, useLocation } from 'react-router-dom';
import { Home, BookOpen, MessageSquare, Layers, Menu as MenuIcon, Film } from 'lucide-react';
import './index.css';

import { ToastProvider } from './ui/Toast';
import { ConfirmProvider } from './ui/Confirm';
import { initTheme, applyAccent, getAccent, applyBgTint, getBgTint } from './logic/theme';
import { repairMissingTranslationsInDecks } from './logic/storage';
import { auth } from './logic/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useProgressSync } from './logic/useProgressSync';
import AuthGate from './components/AuthGate';

import { PathPage } from './pages/PathPage';
import { HomePage } from './pages/HomePage';

/* The deck tabs pull in the 1.6 MB content library and Firebase — load on demand. */
const WordsPage = lazy(() => import('./pages/WordsPage').then((m) => ({ default: m.WordsPage })));
const SentencesPage = lazy(() => import('./pages/SentencesPage').then((m) => ({ default: m.SentencesPage })));
const StoriesPage = lazy(() => import('./pages/StoriesPage').then((m) => ({ default: m.StoriesPage })));
const MorePage = lazy(() => import('./pages/MorePage').then((m) => ({ default: m.MorePage })));
const VerbsPage = lazy(() => import('./pages/VerbsPage').then((m) => ({ default: m.VerbsPage })));
const ProgressPage = lazy(() => import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const MapsPage = lazy(() => import('./pages/MapsPage'));
const VideoStudyPage = lazy(() => import('./pages/VideoStudyPage'));
const ListenPage = lazy(() => import('./pages/ListenPage').then((m) => ({ default: m.ListenPage })));

const PageFallback = () => (
  <div className="rc-screen" style={{ display: 'grid', placeItems: 'center', minHeight: '70dvh' }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div className="spinner" />
      <span className="rc-sub">جاري التحميل…</span>
    </div>
  </div>
);

const TABS = [
  { to: '/', icon: Home, label: 'الرئيسية', end: true },
  { to: '/videos', icon: Film, label: 'الفيديو' },
  { to: '/words', icon: BookOpen, label: 'الكلمات' },
  { to: '/sentences', icon: MessageSquare, label: 'الجمل' },
  { to: '/stories', icon: Layers, label: 'القصص' },
  { to: '/more', icon: MenuIcon, label: 'المزيد' },
];

/* Pages pushed on top of a tab: bottom nav is hidden for a focused reading surface. */
const PUSHED = new Set(['/verbs', '/progress', '/settings', '/listen']);

const Shell = () => {
  const location = useLocation();
  const showNav = !PUSHED.has(location.pathname);

  return (
    <>
      <a href="#main-content" className="rc-skip" data-skip-link="true">
        تخطَّ إلى المحتوى
      </a>
      <main id="main-content" tabIndex={-1} style={{ minHeight: '100dvh' }}>
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      {showNav && (
        <nav className="rc-nav" aria-label="التنقل الرئيسي">
          {TABS.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `rc-nav__item${isActive ? ' is-active' : ''}`}
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
};

const SKIP_KEY = 'repite_skip_auth_v1';
const getSkipFlag = () => {
  try {
    return localStorage.getItem(SKIP_KEY) === '1';
  } catch {
    return false;
  }
};
const setSkipFlag = () => {
  try {
    localStorage.setItem(SKIP_KEY, '1');
  } catch {}
};

function App() {
  const [authReady, setAuthReady] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const cleanupTheme = initTheme();
    applyAccent(getAccent());
    applyBgTint(getBgTint());
    try {
      repairMissingTranslationsInDecks();
    } catch (e) {
      console.warn('repairMissingTranslationsInDecks failed:', e);
    }
    return cleanupTheme;
  }, []);

  /* the gate appears only on a first visit: a stored session (or an explicit
     "continue without account") lets the app open straight into the path */
  useEffect(() => {
    let first = true;
    /* keep listening: a successful sign-in must flip the gate away, and a
       sign-out from Settings must bring it back */
    const off = onAuthStateChanged(auth, (u) => {
      setSignedOut(!u);
      if (first) {
        first = false;
        setAuthReady(true);
      }
    });
    const fallback = setTimeout(() => {
      setAuthReady((ready) => ready || true);
    }, 4000);
    return () => {
      off();
      clearTimeout(fallback);
    };
  }, []);

  useProgressSync();

  if (!authReady) {
    return (
      <div className="rc-screen" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" />
          <div className="rc-sub" style={{ marginTop: 12 }}>جارٍ التحقق من جلستك…</div>
        </div>
      </div>
    );
  }

  if (signedOut && !skipped && !getSkipFlag()) {
    return (
      <ToastProvider>
        <AuthGate
          onSkip={() => {
            setSkipFlag();
            setSkipped(true);
          }}
        />
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <ConfirmProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Shell />}>
              <Route index element={<PathPage />} />
              <Route path="dashboard" element={<HomePage />} />
              <Route path="words" element={<WordsPage />} />
              <Route path="sentences" element={<SentencesPage />} />
              <Route path="stories" element={<StoriesPage />} />
              <Route path="more" element={<MorePage />} />
              <Route path="verbs" element={<VerbsPage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="maps" element={<MapsPage />} />
              <Route path="videos" element={<VideoStudyPage />} />
              <Route path="listen" element={<ListenPage />} />
              {/* legacy deep links */}
              <Route path="stats" element={<Navigate to="/progress" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ConfirmProvider>
    </ToastProvider>
  );
}

export default App;





