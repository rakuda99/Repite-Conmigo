/* =========================================================================
   progressSync.js — Firestore transport for learning progress.

   Local storage stays the source of truth on the device; this module only moves
   the snapshot in and out of `users/{uid}/meta/progress`, merging on both ends
   with the pure rules in progressMerge.js.
   ========================================================================= */

import { auth, db } from './firebase';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { mergeSnapshot } from './progressMerge';
import { invalidatePathCache } from './path';
import { invalidateSrsCache } from './srs';
import { invalidateXpCache } from './xp';

export const PATH_KEY = 'repite_path_v1';
export const SRS_KEY = 'repite_srs_v1';
export const XP_KEY = 'repite_xp_v1';
const LOCAL_STAMP = 'repite_progress_local_at';

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

const parse = (key, fallback) => {
  if (!isBrowser) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

/** Reads the three progress blobs from this device. */
export function readLocalProgress() {
  return {
    path: parse(PATH_KEY, {}),
    srs: parse(SRS_KEY, {}),
    xp: parse(XP_KEY, {}),
    at: Number(parse(LOCAL_STAMP, 0)) || 0,
  };
}

/** Writes a merged snapshot back, then tells the app to re-read. */
export function applyLocalProgress(progress) {
  if (!isBrowser || !progress) return;
  try {
    if (progress.path) localStorage.setItem(PATH_KEY, JSON.stringify(progress.path));
    if (progress.srs) localStorage.setItem(SRS_KEY, JSON.stringify(progress.srs));
    if (progress.xp) localStorage.setItem(XP_KEY, JSON.stringify(progress.xp));
    localStorage.setItem(LOCAL_STAMP, String(Date.now()));
  } catch {}
  /* the modules cache their payloads in memory — drop them before the UI re-reads */
  try {
    invalidatePathCache();
    invalidateSrsCache();
    invalidateXpCache();
  } catch {}
  window.dispatchEvent(new Event('repite_progress_updated'));
  try {
    window.dispatchEvent(new Event('repite_path_updated'));
    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch {}
}

/** Marks local progress as changed so the push debounce knows to run. */
export function touchLocalProgress() {
  if (!isBrowser) return;
  try {
    localStorage.setItem(LOCAL_STAMP, String(Date.now()));
  } catch {}
}

const progressDoc = (uid) => doc(db, 'users', uid, 'meta', 'progress');

/** Push: merge what is in the cloud with what is here, write the union. */
export async function pushProgress(uid = auth?.currentUser?.uid) {
  if (!uid) return null;
  const local = readLocalProgress();
  const ref = progressDoc(uid);
  let cloud = null;
  try {
    const snap = await getDoc(ref);
    cloud = snap.exists() ? snap.data() : null;
  } catch {
    /* offline: fall back to a plain write of the local snapshot */
  }
  const merged = mergeSnapshot({ path: local.path, srs: local.srs, xp: local.xp }, cloud);
  await setDoc(
    ref,
    {
      path: merged.path || {},
      srs: merged.srs || {},
      xp: merged.xp || {},
      updatedAt: serverTimestamp(),
      updatedAtMs: Date.now(),
      device: isBrowser ? navigator.userAgent.slice(0, 120) : '',
    },
    { merge: false }
  );
  return merged;
}

/** Pull: merge the cloud snapshot into the device and apply it. */
export async function pullProgress(uid = auth?.currentUser?.uid) {
  if (!uid) return null;
  const snap = await getDoc(progressDoc(uid));
  if (!snap.exists()) return null;
  const cloud = snap.data();
  const local = readLocalProgress();
  const merged = mergeSnapshot({ path: local.path, srs: local.srs, xp: local.xp }, cloud);
  applyLocalProgress(merged);
  return merged;
}

/** Live updates while the app is open (other devices, second tab). */
export function watchProgress(uid, onMerged) {
  if (!uid) return () => {};
  return onSnapshot(progressDoc(uid), (snap) => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const cloud = snap.data();
    const local = readLocalProgress();
    const merged = mergeSnapshot({ path: local.path, srs: local.srs, xp: local.xp }, cloud);
    applyLocalProgress(merged);
    onMerged?.(merged, cloud);
  });
}

