import { db, auth } from './firebase';
import { collection, doc, setDoc, getDocs, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { determineContentType } from './wordClassifier';

const DECKS_COLLECTION = 'community_decks';
const LESSONS_COLLECTION = 'lessons';

// Upload a deck directly from PC to the cloud (for phone app & community)
export const uploadDeckToCloud = async (deck) => {
  try {
    if (!auth.currentUser) {
      try {
        await signInAnonymously(auth);
      } catch (e) {
        console.warn("Auth warning:", e);
      }
    }

    const title = typeof deck.title === 'string' 
      ? deck.title 
      : (deck.title?.['ar-SA'] || deck.title?.['en-US'] || 'مجموعة جديدة');

    const cleanTitle = title.trim();
    const docId = cleanTitle.replace(/[/\\]/g, "_");

    const sentences = deck.sentences || [];
    const cards = sentences.map((s, idx) => {
      const text = s.text || s.es || '';
      const translation = s.translation || s.ar || '';
      return {
        id: s.id !== undefined ? s.id : idx, // preserve ID if exists
        text: text,
        translation: translation,
        targetLang: s.targetLang || 'es',
        sourceLang: s.sourceLang || 'ar',
        category: cleanTitle,
        contentType: determineContentType(text, cleanTitle),
        audioUrl: s.audioUrl || null,
        slowAudioUrl: s.slowAudioUrl || null,
        phoneticHint: s.phoneticHint || null,
        validationTags: s.validationTags || null,
        imageUrl: s.imageUrl || null,
        externalId: s.externalId || null,
        localAudioPath: null,
        pronunciationScore: 0,
        memorizationDifficulty: 0
      };
    });

    const lessonDoc = {
      id: docId,
      title: cleanTitle,
      author: 'الكمبيوتر',
      uploadedAt: serverTimestamp(),
      targetLanguage: 'es',
      rawLevel: 'beginner',
      type: 'remote',
      content: cards
    };

    // 1. Save to "lessons" collection so the Android app fetches it in "المكتبة السحابية 🌍"
    await setDoc(doc(db, LESSONS_COLLECTION, docId), lessonDoc);

    // 2. Also save to "community_decks" for web app compatibility
    try {
      await setDoc(doc(db, DECKS_COLLECTION, docId), {
        ...deck,
        title: typeof deck.title === 'object' ? deck.title : { 'ar-SA': cleanTitle, 'en-US': cleanTitle },
        sentences: cards,
        uploadedAt: serverTimestamp(),
        author: 'الكمبيوتر'
      });
    } catch (e) {}

    return docId;
  } catch (error) {
    console.error("Error uploading deck: ", error);
    throw error;
  }
};

// Update an existing deck in the cloud by applying changes to matching IDs
export const updateDeckInCloud = async (deckId, updatedCardsMap) => {
  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    // Update in lessons
    let updateCount = 0;
    const { getDoc } = await import('firebase/firestore');
    
    const lessonRef = doc(db, LESSONS_COLLECTION, deckId);
    const lessonSnap = await getDoc(lessonRef);
    
    if (lessonSnap.exists()) {
      const lessonData = lessonSnap.data();
      const newContent = (lessonData.content || []).map(card => {
        if (updatedCardsMap.has(String(card.id))) {
          const updatedCard = updatedCardsMap.get(String(card.id));
          updateCount++;
          return { ...card, text: updatedCard.Source_Text, translation: updatedCard.Translation };
        }
        return card;
      });
      await setDoc(lessonRef, { content: newContent }, { merge: true });
    }

    // Update in community_decks
    const deckRef = doc(db, DECKS_COLLECTION, deckId);
    const deckSnap = await getDoc(deckRef);
    if (deckSnap.exists()) {
      const deckData = deckSnap.data();
      const newSentences = (deckData.sentences || []).map(card => {
        if (updatedCardsMap.has(String(card.id))) {
          const updatedCard = updatedCardsMap.get(String(card.id));
          return { ...card, text: updatedCard.Source_Text, es: updatedCard.Source_Text, translation: updatedCard.Translation, ar: updatedCard.Translation };
        }
        return card;
      });
      await setDoc(deckRef, { sentences: newSentences }, { merge: true });
    }

    return updateCount;
  } catch (error) {
    console.error("Error updating deck: ", error);
    throw error;
  }
};

// Fetch community decks from the cloud
export const fetchCommunityDecks = async () => {
  try {
    const q = query(collection(db, DECKS_COLLECTION), orderBy('uploadedAt', 'desc'), limit(20));
    const querySnapshot = await getDocs(q);
    const decks = [];
    querySnapshot.forEach((doc) => {
      decks.push({ id: doc.id, ...doc.data() });
    });
    return decks;
  } catch (error) {
    console.error("Error fetching decks: ", error);
    throw error;
  }
};
