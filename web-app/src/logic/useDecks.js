import { useState, useEffect } from 'react';
import { determineContentType } from './wordClassifier';
import { getDeletedCards, isDeckDeleted, deleteDeckFromLocalStorage } from './storage';

const defaultMixDeck = {
  id: 'custom_mix_deck',
  title: { 'ar-SA': 'مجموعة mix', 'en-US': 'mix' },
  rawLevel: 'الجمل والكلمات المنقولة',
  icon: '🔀',
  color: 'bg-purple-800',
  sentences: []
};

const deduplicateSentences = (sentences) => {
  const seen = new Set();
  return (sentences || []).filter(s => {
    const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
    if (!key) return false;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const cleanCustomDecks = (decks) => {
  if (!Array.isArray(decks)) return [defaultMixDeck];
  const deletedSet = getDeletedCards();
  // Filter out any duplicate "الجمل اليوميه" or "مجموعة الكلمات" custom deck since it is rendered by dailyDeck / mainWordsDeck
  const filtered = decks.filter(d => {
    const arTitle = d.title?.['ar-SA'] || '';
    return d.id !== 'daily_sentences_main' && arTitle !== 'الجمل اليوميه' && arTitle !== 'الجمل اليومية' &&
           d.id !== 'custom_words_main' && arTitle !== 'مجموعة الكلمات';
  }).map(d => {
    const title = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || ''));
    const deckKey = title.trim().toLowerCase();
    const idKey = (d.id || '').trim().toLowerCase();
    const sanitizedSentences = (d.sentences || [])
      .filter(s => {
        const key = (s.es || s.translation || s.text || '').trim().toLowerCase();
        if (!key) return false;
        if (deletedSet.has(key) || (deckKey && deletedSet.has(`${deckKey}:::${key}`)) || (idKey && deletedSet.has(`${idKey}:::${key}`))) return false;
        return true;
      })
      .map(s => {
        const text = s.es || s.translation || s.text || '';
        return {
          ...s,
          contentType: s.contentType === 'sentence' || s.type === 'sentences'
            ? 'sentence'
            : s.savedFromStory
              ? 'word'
              : s.contentType || determineContentType(text, title)
        };
      });
    return { ...d, sentences: deduplicateSentences(sanitizedSentences) };
  });
  
  let mix = filtered.find(d => d.id === 'custom_mix_deck' || d.title?.['ar-SA'] === 'mix' || d.title?.['ar-SA'] === 'مجموعة mix');
  if (!mix) {
    return [defaultMixDeck, ...filtered];
  }
  return filtered;
};

const mergeDuplicateCustomDecks = (decks) => {
  const mergedMap = new Map();
  decks.forEach(deck => {
    const titleStr = (typeof deck.title === 'string' ? deck.title : (deck.title?.['ar-SA'] || deck.title?.['en-US'] || '')).trim();
    if (!titleStr && deck.id !== 'custom_mix_deck') return;
    const key = (titleStr || deck.id || '').toLowerCase();
    
    if (mergedMap.has(key)) {
      const existing = mergedMap.get(key);
      const existingSentences = existing.sentences || [];
      const newSentences = deck.sentences || [];
      existing.sentences = deduplicateSentences([...existingSentences, ...newSentences]);
    } else {
      mergedMap.set(key, { ...deck });
    }
  });
  return Array.from(mergedMap.values());
};
export function useDecks(initialDecks = []) {
  const [, setStorageTick] = useState(0);
  const [customDecks, setCustomDecks] = useState(() => {
    try {
      const saved = localStorage.getItem('repite_custom_decks');
      let decks = saved ? JSON.parse(saved) : [];
      decks = mergeDuplicateCustomDecks(decks);
      const cleaned = cleanCustomDecks(decks);
      localStorage.setItem('repite_custom_decks', JSON.stringify(cleaned));
      return cleaned;
    } catch {
      return [defaultMixDeck];
    }
  });

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('repite_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
  }, [customDecks]);

  useEffect(() => {
    const handleStorageUpdate = () => {
      setStorageTick(t => t + 1);
      try {
        const saved = localStorage.getItem('repite_custom_decks');
        if (saved) {
          let decks = JSON.parse(saved);
          decks = mergeDuplicateCustomDecks(decks);
          const cleaned = cleanCustomDecks(decks);
          setCustomDecks(cleaned);
        }
      } catch {}
    };
    window.addEventListener('repite_decks_updated', handleStorageUpdate);
    window.addEventListener('repite_words_updated', handleStorageUpdate);
    return () => {
      window.removeEventListener('repite_decks_updated', handleStorageUpdate);
      window.removeEventListener('repite_words_updated', handleStorageUpdate);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('repite_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const deletedSet = getDeletedCards();
  const isDeleted = (s, deckKey, deckId) => {
    const cardKey = (s.es || s.translation || s.text || '').trim().toLowerCase();
    if (!cardKey) return true;
    if (deletedSet.has(cardKey)) return true;
    if (deckKey && deletedSet.has(`${deckKey}:::${cardKey}`)) return true;
    if (deckId && deletedSet.has(`${deckId}:::${cardKey}`)) return true;
    return false;
  };

  const isDailyDeckItem = (d) => {
    if (!d) return false;
    if (d.isDailyDeck || d.isMainWordsDeck) return true;
    if (d.id === 'daily_sentences_main' || d.id === 'daily_sentences' || d.id === 'daily' || d.id === 'custom_words_main') return true;
    const arTitle = (d.title?.['ar-SA'] || (typeof d.title === 'string' ? d.title : '')).replace(/\s+/g, ' ').trim();
    return arTitle === 'الجمل اليوميه' || arTitle === 'الجمل اليومية' || arTitle === 'مجموعة الكلمات';
  };

  // Smart merge customDecks and initialDecks by title
  const mergedDecksMap = new Map();

  // 1. Daily deck from initialDecks first
  (initialDecks || []).forEach(d => {
    if (isDailyDeckItem(d)) {
      const key = (d.id || d.title?.['ar-SA'] || d.title?.['en-US'] || '').trim().toLowerCase();
      mergedDecksMap.set(key, d);
    }
  });

  // 2. Custom decks
  customDecks.forEach(d => {
    if (isDailyDeckItem(d)) return;
    const key = (d.id || d.title?.['ar-SA'] || d.title?.['en-US'] || '').trim().toLowerCase();
    const titleKey = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || '')).trim().toLowerCase();
    const filteredSentences = deduplicateSentences(
      (d.sentences || []).filter(s => !isDeleted(s, titleKey || key, d.id))
    );
    mergedDecksMap.set(key, { ...d, sentences: filteredSentences });
  });

  // 3. Initial decks
  (initialDecks || []).forEach(d => {
    const key = (d.id || d.title?.['ar-SA'] || d.title?.['en-US'] || '').trim().toLowerCase();
    const titleKey = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || '')).trim().toLowerCase();
    if (mergedDecksMap.has(key)) {
      if (isDailyDeckItem(d)) return;
      const custom = mergedDecksMap.get(key);
      const existingSentences = custom.sentences || [];
      const existingKeys = new Set(existingSentences.map(s => (s.es || s.text || s.translation || '').trim().toLowerCase()));
      
      const extra = (d.sentences || []).filter(s => {
        const cardKey = (s.es || s.text || s.translation || '').trim().toLowerCase();
        return cardKey && !existingKeys.has(cardKey) && !isDeleted(s, titleKey || key, d.id);
      });

      mergedDecksMap.set(key, {
        ...d,
        ...custom,
        sentences: deduplicateSentences([...existingSentences, ...extra])
      });
    } else {
      const filtered = deduplicateSentences(
        (d.sentences || []).filter(s => !isDeleted(s, titleKey || key, d.id))
      );
      mergedDecksMap.set(key, { ...d, sentences: filtered });
    }
  });

  const allDecks = Array.from(mergedDecksMap.values()).filter(d => !isDeckDeleted(d)).sort((a, b) => {
    const aDaily = isDailyDeckItem(a);
    const bDaily = isDailyDeckItem(b);
    if (aDaily && !bDaily) return -1;
    if (!aDaily && bDaily) return 1;
    return 0;
  });

  const addCustomDeck = (deck) => {
    const titleStr = (typeof deck.title === 'string' ? deck.title : (deck.title?.['ar-SA'] || deck.title?.['en-US'] || '')).trim();
    if (!titleStr) return;
    const key = titleStr.toLowerCase();
    
    const existingIdx = customDecks.findIndex(d => {
      const existingTitle = (typeof d.title === 'string' ? d.title : (d.title?.['ar-SA'] || d.title?.['en-US'] || '')).trim().toLowerCase();
      return existingTitle === key;
    });

    if (existingIdx !== -1) {
      const newDecks = [...customDecks];
      const existing = newDecks[existingIdx];
      const existingSentences = existing.sentences || [];
      const newSentences = deck.sentences || [];
      existing.sentences = deduplicateSentences([...existingSentences, ...newSentences]);
      setCustomDecks(newDecks);
    } else {
      setCustomDecks([{ ...deck, id: 'custom_' + Date.now().toString(), isCustomDeck: true }, ...customDecks]);
    }
  };
  
  const updateCustomDeck = (updatedDeck) => {
    setCustomDecks(customDecks.map(d => d.id === updatedDeck.id ? updatedDeck : d));
  };

  const deleteCustomDeck = (target) => {
    const id = typeof target === 'object' ? target?.id : target;
    const titleAr = typeof target === 'object' ? target?.title?.['ar-SA'] : null;
    const titleEn = typeof target === 'object' ? target?.title?.['en-US'] : null;
    const titleStr = typeof target === 'string' ? target : null;

    if (id === 'custom_mix_deck' || titleAr === 'mix' || titleAr === 'مجموعة mix') {
      alert('لا يمكن حذف مجموعة mix الرئيسية.');
      return;
    }

    deleteDeckFromLocalStorage(target);
    setStorageTick(t => t + 1);

    setCustomDecks(prev => prev.filter(d => {
      if (id && d.id === id) return false;
      if (titleAr && (d.title?.['ar-SA'] === titleAr || d.title?.['en-US'] === titleAr)) return false;
      if (titleEn && (d.title?.['ar-SA'] === titleEn || d.title?.['en-US'] === titleEn)) return false;
      if (titleStr && (d.id === titleStr || d.title?.['ar-SA'] === titleStr || d.title?.['en-US'] === titleStr)) return false;
      return true;
    }));

    setFavorites(prev => prev.filter(favId => {
      if (id && favId === id) return false;
      if (titleAr && favId === titleAr) return false;
      if (titleEn && favId === titleEn) return false;
      if (titleStr && favId === titleStr) return false;
      return true;
    }));
  };

  const isFavorite = (deckId, title) => {
    if (deckId && favorites.includes(deckId)) return true;
    if (title) {
      const t = typeof title === 'string' ? title : (title['ar-SA'] || title['en-US'] || '');
      if (t && favorites.includes(t)) return true;
      if (t && favorites.includes(t.trim())) return true;
      if (t && favorites.includes(t.replace(/\s+/g, '_'))) return true;
      if (title['ar-SA'] && favorites.includes(title['ar-SA'])) return true;
      if (title['en-US'] && favorites.includes(title['en-US'])) return true;
    }
    return false;
  };

  const toggleFavorite = (deckId, title) => {
    const target = deckId || (typeof title === 'string' ? title : (title?.['ar-SA'] || title?.['en-US']));
    if (isFavorite(deckId, title)) {
      const tAr = typeof title === 'object' ? title?.['ar-SA'] : null;
      const tEn = typeof title === 'object' ? title?.['en-US'] : null;
      setFavorites(favorites.filter(id => id !== deckId && id !== target && id !== tAr && id !== tEn));
    } else {
      setFavorites([...favorites, target]);
    }
  };

  return {
    allDecks,
    customDecks,
    favorites,
    addCustomDeck,
    updateCustomDeck,
    deleteCustomDeck,
    toggleFavorite,
    isFavorite
  };
}


