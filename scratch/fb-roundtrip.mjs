import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';
import { initializeAuth, signInWithEmailAndPassword, browserLocalPersistence } from 'firebase/auth';

const cfg = { apiKey: 'AIzaSyCjcEWZU2Y_EBPcTx5lu0Tg-y3tYKu13BQ', authDomain: 'repite-conmigo.firebaseapp.com', projectId: 'repite-conmigo', appId: '1:245336262893:web:4423a5cc24e87e7043a4e4' };
const app = initializeApp(cfg);
const auth = initializeAuth(app, { persistence: [browserLocalPersistence] });
const db = getFirestore(app);
const email = process.argv[2], password = process.argv[3];
const cred = await signInWithEmailAndPassword(auth, email, password);
console.log('signed in uid:', cred.user.uid.slice(0, 8) + '…');
const ref = doc(db, 'users', cred.user.uid, 'meta', 'progress');
await setDoc(ref, { path: { units: {} }, srs: { cards: {} }, xp: { total: 1 }, updatedAtMs: Date.now() });
const snap = await getDoc(ref);
console.log('roundtrip ok:', snap.exists(), 'xp:', snap.data().xp.total);
