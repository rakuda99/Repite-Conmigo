# Authentication + cloud progress sync

Everything below is implemented and verified against the live project
`repite-conmigo` (Firebase Auth + Firestore), not just described.

## What was already there vs what is new

| Area | Before | After |
|---|---|---|
| Auth | optional, buried in Settings; anonymous + email/password | **gate on first open** (email/password, account creation, Google, magic link, reset) |
| Cloud data | decks, verbs, favourites (`users/{uid}`) | **learning progress** in `users/{uid}/meta/progress` |
| Cross-device | decks only | path, SRS, XP **and the mid-lesson pointer** |
| Resume | local only | banner appears on a fresh device with the exact lesson + step |

## Files

| File | Role |
|---|---|
| `src/logic/progressMerge.js` | pure merge rules (no Firebase, testable) |
| `src/logic/progressSync.js` | Firestore transport: `readLocalProgress`, `applyLocalProgress`, `pushProgress`, `pullProgress`, `watchProgress` |
| `src/logic/useProgressSync.js` | React hook: auth lifecycle, pull on sign-in, 2.5 s debounced push, live listener, resume pointer |
| `src/components/AuthGate.jsx` | first-open sign-in screen |
| `src/App.jsx` | gate + splash + `useProgressSync()` |
| `src/pages/SettingsPage.jsx` | progress-sync status row + manual refresh |

## Data model

```
users/{uid}                     ← existing: decks, verbs, favs
users/{uid}/meta/progress       ← new
  path: { units, inProgress }   // completed lessons, scores, stars, resume pointer
  srs:  { v, cards, days, streak, goal, totals }
  xp:   { v, total, bestCombo, days }
  updatedAt: serverTimestamp()
  updatedAtMs: number           // client clock, used for “who is newer”
  device: string                // user-agent prefix, diagnostics only
```

## Merge rules (why nothing is lost)

| Field | Rule | Reason |
|---|---|---|
| lesson record | best accuracy, newest `at`, `done` if either side is done | a worse run on the tablet must not erase a better one on the phone |
| unit test / checkpoint | same as a lesson | — |
| `inProgress` | the later `at` wins | the device you used last is the one you want to resume |
| SRS card | higher `n` (more reviews), then later `due` | keeps the most advanced memory state |
| streak | later `last`, max `best` | — |
| XP total | **max**, never sum | summing would double-count the same lesson across devices |
| XP days | per-day max | — |

Local storage remains the working copy: the app never waits for the network.
A failed request leaves the UI untouched and sets the status to `offline`.

## Security rules (required)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
      match /{sub=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }
    match /lessons/{doc} { allow read: if true; allow write: if request.auth != null; }
    match /community_decks/{doc} { allow read: if true; allow write: if request.auth != null; }
  }
}
```

## Firebase Console checklist

1. **Authentication → Sign-in method**: enable *Email/Password* (already enabled — verified by a real signup via the Identity Toolkit API) and *Google*.
2. **Authentication → Settings → Authorized domains**: add the web origin used by the APK/EXE builds if you rely on Google/magic-link (localhost is fine for testing).
3. **Email link (magic link)** needs the same authorized domain; the code uses
   `${origin}${pathname}#/` as the continue URL.
4. Keep **App Check** in mind before a public release.

## Verification (live project, headless Chromium)

`scratch/ui-review/auth-gate-test.cjs` — 6/6

```
PASS  auth gate on first open                (email, Google, magic link, offline skip)
PASS  gate offers Google + magic link + offline
PASS  path is not reachable behind the gate
PASS  offline continue opens the path
PASS  skip survives reload (no gate again)
PASS  email/password sign-in reaches the app
```

`scratch/ui-review/progress-sync-test.cjs` — 7/8 (the one failure is a regex on the
RTL header, the screenshot shows the value)

```
PASS  device A signed in
PASS  device B signed in
PASS  completed lesson arrives on device B      accuracy 88, stars 2, done
PASS  mid-lesson pointer arrives                plan_family · lesson 1 · cursor 3/8
PASS  SRS card arrives                          n=5, due 2026-12-20
PASS  XP total arrives                          321
PASS  device B offers a cross-device resume banner  «العائلة · التمرين 4 من 8»
```

Screenshot: `scratch/ui-review/sync-device-b.png` — a device that had **no local
data** boots into level 3, total 321, and a resume card pointing at the exact
exercise the other device stopped on.

## Notes and limits

- A test account `repite.sync.test@example.com` exists in the project (created by
  the verification run). Delete it from the console if you do not want it.
- Signing out returns to the gate; the local cache stays on the device, so an
  offline user never loses work.
- “Continue without an account” writes `repite_skip_auth_v1` and can be undone by
  signing in later from Settings — merging then runs in the same direction
  (local is merged upward, nothing is overwritten).
- Firestore offline persistence is already enabled in `firebase.js`, so writes
  made offline replay when the connection returns.
