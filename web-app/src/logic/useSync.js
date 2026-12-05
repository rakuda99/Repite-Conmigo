import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { doc, getDoc, setDoc, deleteDoc, onSnapshot, collection, getDocs } from 'firebase/firestore';
import { isDeckDeleted } from './storage';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, signInAnonymously } from 'firebase/auth';

let hasAutoSynced = false;
let globalSyncLocalToCloud = null;

export const syncLocalToCloud = async (uid = auth?.currentUser?.uid) => {
  if (globalSyncLocalToCloud) {
    return await globalSyncLocalToCloud(uid);
  }
  return false;
};

export const useSync = () => {
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('جاهز'); // 'جاهز', 'جاري المزامنة...', 'تمت المزامنة', 'خطأ'
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser && !hasAutoSynced) {
        hasAutoSynced = true;
        // Automatically sync when user logs in or app opens
        syncLocalToCloud(currentUser.uid).catch(err => console.warn("Background auto-sync failed:", err));
        setupCloudListener(currentUser.uid);
      } else if (currentUser && hasAutoSynced) {
        // Just setup the listener if already synced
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
  const syncLocalToCloud = async (uid = auth?.currentUser?.uid) => {
    if (!uid) return;
    globalSyncLocalToCloud = syncLocalToCloud;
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

      // Helper to extract clean deck key for matching
      const getDeckKey = (d) => {
        if (!d) return '';
        const title = typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || d.id || '');
        return title.replace(/\s+/g, '_').trim().toLowerCase();
      };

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
          const idKey = (d.id || '').trim().toLowerCase();
          const filtered = (d.sentences || []).filter(s => {
            const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
            if (!key) return false;
            if (deletedSet.has(key) || (deckKey && deletedSet.has(`${deckKey}:::${key}`)) || (idKey && deletedSet.has(`${idKey}:::${key}`))) return false;
            return true;
          });
          return { ...d, sentences: filtered };
        });
      };

      const mergeDecksList = (arr1, arr2) => {
        const map = new Map();
        (arr2 || []).forEach(item => {
          const k = getDeckKey(item);
          if (k) map.set(k, item);
        });
        (arr1 || []).forEach(item => {
          const k = getDeckKey(item);
          if (k) {
            if (map.has(k)) {
              const existing = map.get(k);
              const existingSentences = existing.sentences || [];
              const newSentences = item.sentences || [];
              const seen = new Set();
              const combined = [];
              [...newSentences, ...existingSentences].forEach(s => {
                const sKey = (s.es || s.text || s.translation || '').trim().toLowerCase();
                if (sKey && !seen.has(sKey)) {
                  seen.add(sKey);
                  combined.push(s);
                }
              });
              map.set(k, { ...existing, ...item, sentences: combined });
            } else {
              map.set(k, item);
            }
          }
        });
        return Array.from(map.values());
      };

      // 1. Pull from master mobile profile (rakuda99@gmail.com)
      const masterUid = 'c5p1uylCUAa0IPqWi58bHGurNFl2';
      try {
        const masterDoc = await getDoc(doc(db, 'users', masterUid));
        if (masterDoc.exists()) {
          const mData = masterDoc.data();
          if (mData) {
            if (mData.decks && mData.decks.length > 0) {
              cloudData.decks = mergeDecksList(cloudData.decks || [], cleanDeckSentences(mData.decks));
            }
            if (mData.favs && mData.favs.length > 0) {
              cloudData.favs = Array.from(new Set([...(cloudData.favs || []), ...mData.favs]));
            }
            if (mData.favoriteDecks && mData.favoriteDecks.length > 0) {
              cloudData.favs = Array.from(new Set([...(cloudData.favs || []), ...mData.favoriteDecks]));
            }
            if (mData.verbs && mData.verbs.length > 0) {
              const mapV = new Map();
              (mData.verbs || []).forEach(v => mapV.set(v.infinitive, v));
              (cloudData.verbs || []).forEach(v => mapV.set(v.infinitive, v));
              cloudData.verbs = Array.from(mapV.values());
            }
          }
        }
      } catch (e) {
        console.warn("Master profile sync fallback:", e);
      }

      // 2. Pull all remote lessons from Firestore 'lessons' collection (where Android app pushes its categories)
      try {
        const lessonsSnap = await getDocs(collection(db, 'lessons'));
        const remoteLessonsDecks = [];
        lessonsSnap.forEach(docSnap => {
          const lData = docSnap.data();
          if (lData && lData.content && Array.isArray(lData.content) && lData.content.length > 0) {
            const lTitle = (lData.title || docSnap.id).trim();
            const sentences = lData.content.map((c, idx) => ({
              id: idx,
              es: (c.text || c.es || '').trim(),
              ar: (c.translation || c.ar || '').trim(),
              translation: (c.translation || c.ar || '').trim(),
              contentType: c.contentType || 'word'
            })).filter(s => s.es);
            if (sentences.length > 0) {
              remoteLessonsDecks.push({
                id: docSnap.id.replace(/\s+/g, '_'),
                title: { 'ar-SA': lTitle, 'en-US': lTitle },
                sentences: sentences
              });
            }
          }
        });
        if (remoteLessonsDecks.length > 0) {
          cloudData.decks = mergeDecksList(cloudData.decks || [], cleanDeckSentences(remoteLessonsDecks));
        }
      } catch (err) {
        console.warn("Fetching lessons collection:", err);
      }

      const mergedVerbs = (() => {
        const map = new Map();
        (cloudData.verbs || []).forEach(v => map.set(v.infinitive, v));
        (verbs || []).forEach(v => map.set(v.infinitive, v));
        return Array.from(map.values());
      })();

      const mergedDecks = cleanDeckSentences(mergeDecksList(decks, cloudData.decks || []));
      const mergedFavs = Array.from(new Set([...favs, ...(cloudData.favs || [])]));

      const now = new Date().toISOString();
      localStorage.setItem('repite_last_local_change', now);

      await setDoc(userRef, {
        verbs: mergedVerbs,
        decks: mergedDecks,
        favs: mergedFavs,
        deletedCards: mergedDeleted,
        lastUpdated: now
      }, { merge: true });

      // Synchronize custom decks with Firestore 'lessons' collection for two-way mobile sync
      for (const deck of mergedDecks) {
        const title = (typeof deck.title === 'string' ? deck.title : (deck.title?.['ar-SA'] || deck.title?.['en-US'] || '')).trim();
        if (title) {
          try {
            const lessonRef = doc(db, 'lessons', title);
            if (!deck.sentences || deck.sentences.length === 0) {
              await deleteDoc(lessonRef);
            } else {
              const content = deck.sentences.map((s, idx) => {
                const textVal = (s.es || s.text || '').trim();
                const transVal = (s.translation || s.ar || '').trim();
                return {
                  id: idx,
                  text: textVal,
                  translation: transVal,
                  category: title,
                  contentType: s.contentType || (!textVal.includes(' ') ? 'word' : 'sentence'),
                  targetLang: 'es',
                  sourceLang: 'ar',
                  pronunciationScore: 0,
                  memorizationDifficulty: 0
                };
              });
              await setDoc(lessonRef, {
                id: title,
                title: title,
                content: content,
                type: 'remote',
                rawLevel: 'beginner',
                lastUpdated: now
              }, { merge: false });
            }
          } catch (err) {
            console.warn(`Sync to lessons/${title} skipped:`, err);
          }
        }
      }

      // Save back to local storage
      localStorage.setItem('repite_custom_verbs', JSON.stringify(mergedVerbs));
      localStorage.setItem('repite_custom_decks', JSON.stringify(mergedDecks.filter(d => !isDeckDeleted(d))));
      localStorage.setItem('repite_favorites', JSON.stringify(mergedFavs));
      localStorage.setItem('repite_deleted_cards', JSON.stringify(mergedDeleted));

      // Sync saved words
      const savedWordsDeck = mergedDecks.find(d => {
        const t = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || ''));
        return t === 'الكلمات المختارة' || d.id === 'custom_saved_words';
      });
      if (savedWordsDeck && savedWordsDeck.sentences && savedWordsDeck.sentences.length > 0) {
        localStorage.setItem('repite_saved_custom_words', JSON.stringify(savedWordsDeck.sentences));
        window.dispatchEvent(new Event('repite_words_updated'));
      }

      window.dispatchEvent(new Event('repite_decks_updated'));
      setSyncStatus('تمت المزامنة بنجاح');
      setLastSync(new Date());
      return true;
    } catch (error) {
      console.error("Sync Error", error);
      setSyncStatus('خطأ في المزامنة. تأكد من الإنترنت');
      throw error;
    }
  };

  const setupCloudListener = (uid) => {
    const userRef = doc(db, 'users', uid);
    return onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists() && docSnap.metadata.hasPendingWrites === false) {
        const data = docSnap.data();
        if (data) {
          // Last-Write-Wins check: if local changes are newer than cloud update, do not overwrite local
          const localChange = localStorage.getItem('repite_last_local_change');
          if (localChange && data.lastUpdated) {
            const localTime = new Date(localChange).getTime();
            const cloudTime = new Date(data.lastUpdated).getTime();
            if (localTime > cloudTime) {
              console.log("Local state is newer than cloud. Pushing local state to cloud instead of overwriting.");
              syncLocalToCloud(uid).catch(e => console.warn(e));
              return;
            }
          }

          try {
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
            if (Array.isArray(data.decks)) {
              const delSet = new Set((JSON.parse(localStorage.getItem('repite_deleted_cards') || '[]')).map(k => (k || '').toLowerCase()));
            const cleanedDecks = data.decks.filter(d => !isDeckDeleted(d)).map(d => {
              const title = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || ''));
              const deckKey = title.trim().toLowerCase();
              const idKey = (d.id || '').trim().toLowerCase();
              return {
                ...d,
                sentences: (d.sentences || []).filter(s => {
                  const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
                  if (!key) return false;
                  if (delSet.has(key) || (deckKey && delSet.has(`${deckKey}:::${key}`)) || (idKey && delSet.has(`${idKey}:::${key}`))) return false;
                  return true;
                })
              };
            });
            localStorage.setItem('repite_custom_decks', JSON.stringify(cleanedDecks));
          }
          if (data.favs) localStorage.setItem('repite_favorites', JSON.stringify(data.favs));
          setLastSync(new Date());
          window.dispatchEvent(new Event('repite_decks_updated'));
          } catch (err) {
            console.warn("Error parsing snapshot data:", err);
          }
        }
      }
    }, (error) => {
      console.warn("Firestore snapshot listener error:", error);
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
    forceSync: async () => {
      if (user) {
        return await syncLocalToCloud(user.uid);
      } else {
        throw new Error('يرجى تسجيل الدخول أولاً للمزامنة السحابية');
      }
    }
  };
};
