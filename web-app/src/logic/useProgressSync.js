/* =========================================================================
   useProgressSync.js — keeps the device and the cloud in step.

   - pull on sign-in (and on reconnect), merge, apply
   - debounce pushes whenever local progress changes (lesson step, review, XP)
   - never blocks the UI: everything is fire-and-forget with a status string
   ========================================================================= */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { pullProgress, pushProgress, watchProgress, touchLocalProgress } from './progressSync';

const PUSH_DEBOUNCE_MS = 2500;

export const SYNC_EVENT = 'repite_sync_now';

export const useProgressSync = () => {
  const [user, setUser] = useState(null);
  const [state, setState] = useState('idle'); // idle | pulling | pushing | synced | offline
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [resume, setResume] = useState(null);
  const timer = useRef(null);
  const userRef = useRef(null);
  const unwatch = useRef(null);

  const now = () => new Date();

  const push = useCallback(async () => {
    const uid = userRef.current?.uid;
    if (!uid) return;
    setState('pushing');
    try {
      await pushProgress(uid);
      setState('synced');
      setLastSyncAt(now());
    } catch {
      setState('offline');
    }
  }, []);

  /** Debounced push: a lesson can emit many writes in a few seconds. */
  const schedulePush = useCallback(() => {
    if (!userRef.current) return;
    touchLocalProgress();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      push();
    }, PUSH_DEBOUNCE_MS);
  }, [push]);

  const pullNow = useCallback(async () => {
    const uid = userRef.current?.uid;
    if (!uid) return;
    setState('pulling');
    try {
      const merged = await pullProgress(uid);
      setState(merged ? 'synced' : 'synced');
      setLastSyncAt(now());
      const p = merged?.path?.inProgress;
      if (p && p.unitId && typeof p.cursor === 'number' && p.cursor > 0 && !(p.total && p.cursor >= p.total)) {
        setResume(p);
      }
    } catch {
      setState('offline');
    }
  }, []);

  /* auth lifecycle */
  useEffect(() => {
    const off = onAuthStateChanged(auth, (u) => {
      userRef.current = u;
      setUser(u);
      if (u) {
        pullNow();
        unwatch.current?.();
        unwatch.current = watchProgress(u.uid, () => {
          setState('synced');
          setLastSyncAt(now());
        });
      } else {
        unwatch.current?.();
        unwatch.current = null;
        setState('idle');
        setResume(null);
      }
    });
    return () => {
      off();
      unwatch.current?.();
      clearTimeout(timer.current);
    };
  }, [pullNow]);

  /* local progress changes → schedule a push */
  useEffect(() => {
    const onChange = () => schedulePush();
    window.addEventListener('repite_path_updated', onChange);
    window.addEventListener('repite_progress_updated', onChange);
    window.addEventListener(SYNC_EVENT, onChange);
    const onOnline = () => {
      if (userRef.current) pullNow();
    };
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('repite_path_updated', onChange);
      window.removeEventListener('repite_progress_updated', onChange);
      window.removeEventListener(SYNC_EVENT, onChange);
      window.removeEventListener('online', onOnline);
    };
  }, [schedulePush, pullNow]);

  return {
    user,
    state,
    lastSyncAt,
    resume,
    clearResume: () => setResume(null),
    pullNow,
    pushNow: push,
  };
};
