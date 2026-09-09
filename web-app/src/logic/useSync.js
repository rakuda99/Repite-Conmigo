import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, signInAnonymously } from 'firebase/auth';

export const useSync = () => {
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('جاهز'); // 'جاهز', 'جاري المزامنة...', 'تمت المزامنة', 'خطأ'
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Automatically sync when user logs in
        syncLocalToCloud(currentUser.uid);
        setupCloudListener(currentUser.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      setSyncStatus('جاري تسجيل الدخول...');
      await signInWithEmailAndPassword(auth, email, password);
      return true;
    } catch (e) {
      if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') {
        // Auto register if not found for ease of use
        try {
          await createUserWithEmailAndPassword(auth, email, password);
          return true;
        } catch (regError) {
          setSyncStatus('خطأ في الحساب');
          if (regError.code === 'auth/email-already-in-use') {
            throw new Error('هذا البريد مسجل مسبقاً. يرجى إدخال كلمة المرور الصحيحة الخاصة به.');
          }
          if (regError.code === 'auth/weak-password') {
            throw new Error('كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل.');
          }
          throw regError;
        }
      }
      setSyncStatus('خطأ في تسجيل الدخول');
      if (e.code === 'auth/wrong-password') {
        throw new Error('كلمة المرور غير صحيحة.');
      }
      if (e.code === 'auth/invalid-email') {
        throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
      }
      throw e;
    }
  };

  const loginAnonymously = async () => {
    try {
      setSyncStatus('جاري تفعيل السحابة...');
      await signInAnonymously(auth);
      return true;
    } catch (e) {
      setSyncStatus('خطأ في الاتصال');
      console.error(e);
      throw new Error('تعذر تفعيل السحابة: ' + (e.message || e));
    }
  };

  const logout = async () => {
    await signOut(auth);
    setSyncStatus('جاهز');
    setLastSync(null);
  };

  // Upload local data to cloud
  // Upload local data to cloud
  const syncLocalToCloud = async (uid) => {
    if (!uid) return;
    setSyncStatus('جاري الرفع السحابي...');
    try {
      const verbs = JSON.parse(localStorage.getItem('repite_custom_verbs') || '[]');
      const decks = JSON.parse(localStorage.getItem('repite_custom_decks') || '[]');
      const favs = JSON.parse(localStorage.getItem('repite_favorites') || '[]');
      const localDeleted = JSON.parse(localStorage.getItem('repite_deleted_cards') || '[]');
      
      const userRef = doc(db, 'users', uid);
      
      // We read cloud first to merge
      const cloudDoc = await getDoc(userRef);
      let cloudData = cloudDoc.exists() ? cloudDoc.data() : { verbs: [], decks: [], favs: [], deletedCards: [] };
      
      // Union of deleted cards (excluding protected language words)
      const protectedWords = new Set(['español', 'inglés', 'francés', 'alemán', 'italiano', 'portugués', 'japonés', 'chino']);
      const mergedDeleted = Array.from(new Set([...localDeleted, ...(cloudData.deletedCards || [])])).filter(k => {
        const lower = (k || '').toLowerCase().trim();
        const word = lower.includes(':::') ? lower.split(':::')[1] : lower;
        return !protectedWords.has(word);
      });
      const deletedSet = new Set(mergedDeleted.map(k => (k || '').toLowerCase()));

      const cleanDeckSentences = (deckList) => {
        return (deckList || []).map(d => {
          const title = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || ''));
          const deckKey = title.trim().toLowerCase();
          const seen = new Set();
          const filtered = (d.sentences || []).filter(s => {
            const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
            if (!key) return false;
            if (deletedSet.has(key) || (deckKey && deletedSet.has(`${deckKey}:::${key}`))) return false;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          return { ...d, sentences: filtered };
        });
      };

      // Merge by ID - local takes precedence if newer
      const mergeArrays = (arr1, arr2, idKey) => {
        const map = new Map();
        arr2.forEach(item => map.set(item[idKey], item));
        arr1.forEach(item => map.set(item[idKey], item));
        return Array.from(map.values());
      };

      const mergedVerbs = mergeArrays(verbs, cloudData.verbs || [], 'infinitive');
      const mergedDecks = cleanDeckSentences(mergeArrays(decks, cloudData.decks || [], 'id'));
      const mergedFavs = Array.from(new Set([...favs, ...(cloudData.favs || [])]));

      await setDoc(userRef, {
        verbs: mergedVerbs,
        decks: mergedDecks,
        favs: mergedFavs,
        deletedCards: mergedDeleted,
        lastUpdated: new Date().toISOString()
      }, { merge: true });

      // Synchronize custom decks with Firestore 'lessons' collection for two-way mobile sync
      for (const deck of mergedDecks) {
        const title = (typeof deck.title === 'string' ? deck.title : (deck.title?.['ar-SA'] || deck.title?.['en-US'] || '')).trim();
        if (title && deck.sentences && deck.sentences.length > 0) {
          try {
            const lessonRef = doc(db, 'lessons', title);
            const content = deck.sentences.map((s, idx) => ({
              id: idx,
              text: (s.es || s.text || '').trim(),
              translation: (s.translation || s.ar || '').trim(),
              category: title,
              contentType: s.contentType || (!s.text.trim().includes(' ') ? 'word' : 'sentence'),
              targetLang: 'es',
              sourceLang: 'ar',
              pronunciationScore: 0,
              memorizationDifficulty: 0
            }));
            await setDoc(lessonRef, {
              id: title,
              title: title,
              content: content,
              type: 'remote',
              rawLevel: 'beginner'
            }, { merge: true });
          } catch (err) {
            console.warn(`Sync to lessons/${title} skipped:`, err);
          }
        }
      }

      // Save back to local storage
      localStorage.setItem('repite_custom_verbs', JSON.stringify(mergedVerbs));
      localStorage.setItem('repite_custom_decks', JSON.stringify(mergedDecks));
      localStorage.setItem('repite_favorites', JSON.stringify(mergedFavs));
      localStorage.setItem('repite_deleted_cards', JSON.stringify(mergedDeleted));

      window.dispatchEvent(new Event('repite_decks_updated'));
      setSyncStatus('تمت المزامنة بنجاح');
      setLastSync(new Date());
    } catch (error) {
      console.error("Sync Error", error);
      setSyncStatus('خطأ في المزامنة. تأكد من الإنترنت');
    }
  };

  const setupCloudListener = (uid) => {
    const userRef = doc(db, 'users', uid);
    return onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists() && docSnap.metadata.hasPendingWrites === false) {
        const data = docSnap.data();
        if (data) {
          const protectedWords = new Set(['español', 'inglés', 'francés', 'alemán', 'italiano', 'portugués', 'japonés', 'chino']);
          if (data.deletedCards) {
            const curDeleted = JSON.parse(localStorage.getItem('repite_deleted_cards') || '[]');
            const unionDeleted = Array.from(new Set([...curDeleted, ...data.deletedCards])).filter(k => {
              const lower = (k || '').toLowerCase().trim();
              const word = lower.includes(':::') ? lower.split(':::')[1] : lower;
              return !protectedWords.has(word);
            });
            localStorage.setItem('repite_deleted_cards', JSON.stringify(unionDeleted));
          }
          if (data.verbs) localStorage.setItem('repite_custom_verbs', JSON.stringify(data.verbs));
          if (data.decks) {
            const delSet = new Set((JSON.parse(localStorage.getItem('repite_deleted_cards') || '[]')).map(k => (k || '').toLowerCase()));
            const cleanedDecks = data.decks.map(d => {
              const seen = new Set();
              return {
                ...d,
                sentences: (d.sentences || []).filter(s => {
                  const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
                  if (!key || delSet.has(key) || seen.has(key)) return false;
                  seen.add(key);
                  return true;
                })
              };
            });
            localStorage.setItem('repite_custom_decks', JSON.stringify(cleanedDecks));
          }
          if (data.favs) localStorage.setItem('repite_favorites', JSON.stringify(data.favs));
          setLastSync(new Date());
          window.dispatchEvent(new Event('repite_decks_updated'));
        }
      }
    });
  };

  const resetPassword = async (emailToReset) => {
    if (!emailToReset || !emailToReset.trim()) {
      throw new Error('يرجى كتابة البريد الإلكتروني أولاً.');
    }
    await sendPasswordResetEmail(auth, emailToReset.trim());
    return true;
  };

  return {
    user,
    syncStatus,
    lastSync,
    login,
    loginAnonymously,
    logout,
    resetPassword,
    forceSync: () => {
      if (user) syncLocalToCloud(user.uid);
    }
  };
};
