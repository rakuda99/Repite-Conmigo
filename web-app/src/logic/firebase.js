import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth, browserLocalPersistence, indexedDBLocalPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCjcEWZU2Y_EBPcTx5lu0Tg-y3tYKu13BQ",
  authDomain: "repite-conmigo.firebaseapp.com",
  databaseURL: "https://repite-conmigo-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "repite-conmigo",
  storageBucket: "repite-conmigo.firebasestorage.app",
  messagingSenderId: "245336262893",
  appId: "1:245336262893:web:4423a5cc24e87e7043a4e4",
  measurementId: "G-QPX3W5VTZ7"
};

export const FIREBASE_CONFIG = firebaseConfig;

const app = initializeApp(firebaseConfig);

// ─────────────────────────────────────────────────────────
// SAFE FIRESTORE INIT: Use basic getFirestore which always
// works. The deprecated enableMultiTabIndexedDbPersistence
// was crashing in Android WebView environments in Firebase v12.
// Firestore v10+ has built-in persistence by default.
// ─────────────────────────────────────────────────────────
export const db = getFirestore(app);

// Try to enable persistence (non-blocking, won't crash if it fails)
try {
  import("firebase/firestore").then(({ enableMultiTabIndexedDbPersistence }) => {
    if (typeof enableMultiTabIndexedDbPersistence === 'function') {
      enableMultiTabIndexedDbPersistence(db).catch((err) => {
        if (err.code === 'failed-precondition') {
          console.warn("Multiple tabs open, offline mode enabled in only one.");
        } else if (err.code === 'unimplemented') {
          console.warn("Browser doesn't support offline persistence.");
        } else {
          console.warn("Firestore persistence error:", err.message);
        }
      });
    }
  }).catch(() => {
    // Persistence not available, but Firestore itself works fine
  });
} catch(e) {
  console.warn("⚠️ Firestore persistence init skipped:", e.message);
}

export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence]
});

