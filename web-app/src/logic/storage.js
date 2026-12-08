import { determineContentType } from './wordClassifier';

export const saveToCustomDeck = (deckId, title, newItem) => {
  saveBatchToCustomDeck(deckId, title, [newItem]);
};

export const saveBatchToCustomDeck = (deckId, title, itemsList) => {
  try {
    if (!Array.isArray(itemsList) || itemsList.length === 0) return;
    const validItems = itemsList
      .map(item => {
        const es = (item.es || '').trim();
        const ar = (item.ar || item.es || '').trim();
        return {
          es,
          ar,
          text: es,
          translation: ar,
          category: title,
          contentType: determineContentType(es, title)
        };
      })
      .filter(item => Boolean(item.es));

    if (validItems.length === 0) return;

    let customDecks = [];
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) customDecks = JSON.parse(saved);

    let deck = customDecks.find(d => d.id === deckId);
    const newKeys = new Set(validItems.map(i => i.es.toLowerCase()));

    if (deck) {
      deck.sentences = deck.sentences.filter(s => !newKeys.has((s.es || '').toLowerCase()));
      deck.sentences = [...validItems, ...deck.sentences];
    } else {
      deck = {
        id: deckId,
        title: { "ar-SA": title, "en-US": title },
        sentences: validItems
      };
      customDecks.unshift(deck);
    }

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch (e) {
    console.error('Error saving batch to custom deck', e);
  }
};


export const saveWordToDeck = (deckTitle, word, translation) => {
  try {
    console.log("==> [1] Story Title:", deckTitle);
    console.log("==> [2] Word Data to Save:", { word, translation });
    const cleanWord = (word || '').trim();
    const cleanTrans = (translation || '').trim() || 'بدون ترجمة';
    if (!cleanWord) return null;

    let customDecks = [];
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) customDecks = JSON.parse(saved);

    const titleStr = (typeof deckTitle === 'object' 
      ? (deckTitle['ar-SA'] || deckTitle['en-US'] || 'الكلمات المختارة') 
      : deckTitle) || 'الكلمات المختارة';
    const cleanTitle = titleStr.trim();

    // Restore if deleted locally
    restoreDeletedDeck(cleanTitle);

    // Look for existing custom deck with this title or id
    let deck = customDecks.find(d => {
      const ar = d.title?.['ar-SA'];
      const en = d.title?.['en-US'];
      const raw = typeof d.title === 'string' ? d.title : null;
      return (ar && ar.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
             (en && en.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
             (raw && raw.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
             d.id === cleanTitle;
    });

    const newItem = {
      es: cleanWord,
      ar: cleanTrans,
      text: cleanWord,
      translation: cleanTrans,
      category: cleanTitle,
      contentType: 'word',
      savedFromStory: true,
      type: 'words'
    };

    if (deck) {
      deck.type = 'words';
      deck.isWordDeck = true;
      deck.isStoryWordsDeck = true;
      if (!deck.sentences) deck.sentences = [];
      // Remove previous duplicate if exists, place newest at top
      deck.sentences = deck.sentences.filter(s => (s.es || s.text || '').trim().toLowerCase() !== cleanWord.toLowerCase());
      deck.sentences.unshift(newItem);
      if (deck.id) restoreDeletedDeck(deck.id);
      restoreDeletedDeck(deck);
    } else {
      deck = {
        id: 'custom_' + Date.now().toString(),
        title: { 'ar-SA': cleanTitle, 'en-US': cleanTitle },
        rawLevel: 'مجموعة الكلمات',
        icon: '📖',
        color: 'bg-emerald-700',
        isCustomDeck: true,
        isBuiltin: false,
        type: 'words',
        isWordDeck: true,
        isStoryWordsDeck: true,
        sentences: [newItem]
      };
      customDecks.unshift(deck);
      restoreDeletedDeck(deck);
    }

    restoreDeletedCard(cleanWord, cleanTitle);

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
    window.dispatchEvent(new Event('repite_decks_updated'));
    window.dispatchEvent(new Event('repite_words_updated'));
    return cleanTitle;
  } catch (e) {
    console.error('Error saving word to deck:', e);
    return null;
  }
};

export const saveWordToCustomWords = (word, translation) => {
  try {
    const cleanWord = (word || '').trim();
    const cleanTrans = (translation || '').trim();
    if (!cleanWord) return null;

    let saved = localStorage.getItem('repite_saved_custom_words');
    let wordsList = saved ? JSON.parse(saved) : [];

    // Deduplicate: remove if already exists
    wordsList = wordsList.filter(w => (w.es || w.text || '').trim().toLowerCase() !== cleanWord.toLowerCase());

    const newItem = {
      id: 'word_' + Date.now() + '_' + Math.random().toString(36).substring(7),
      es: cleanWord,
      ar: cleanTrans,
      text: cleanWord,
      translation: cleanTrans,
      category: 'مجموعة الكلمات',
      contentType: 'word'
    };

    wordsList.unshift(newItem);
    localStorage.setItem('repite_saved_custom_words', JSON.stringify(wordsList));

    // Also update or create 'custom_words_main' in repite_custom_decks
    let customDecksSaved = localStorage.getItem('repite_custom_decks');
    let customDecks = customDecksSaved ? JSON.parse(customDecksSaved) : [];
    let mainWordDeck = customDecks.find(d => d.id === 'custom_words_main' || d.title?.['ar-SA'] === 'مجموعة الكلمات');

    if (!mainWordDeck) {
      mainWordDeck = {
        id: 'custom_words_main',
        title: { 'ar-SA': 'مجموعة الكلمات', 'en-US': 'My Words' },
        rawLevel: 'الكلمات المحفوظة والمضافة',
        icon: '📚',
        color: 'bg-emerald-800',
        isMainWordsDeck: true,
        sentences: wordsList
      };
      customDecks.unshift(mainWordDeck);
    } else {
      mainWordDeck.sentences = wordsList;
    }

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
    window.dispatchEvent(new Event('repite_decks_updated'));
    window.dispatchEvent(new Event('repite_words_updated'));
    return 'مجموعة الكلمات';
  } catch (e) {
    console.error('Error saving word to custom words:', e);
    return null;
  }
};

export const getSavedCustomWords = () => {
  try {
    const saved = localStorage.getItem('repite_saved_custom_words');
    if (saved) {
      return JSON.parse(saved);
    }
    const customDecksSaved = localStorage.getItem('repite_custom_decks');
    if (customDecksSaved) {
      const decks = JSON.parse(customDecksSaved);
      const main = decks.find(d => d.id === 'custom_words_main' || d.title?.['ar-SA'] === 'مجموعة الكلمات');
      if (main && Array.isArray(main.sentences)) return main.sentences;
    }
  } catch (e) {
    console.error('Error getting saved custom words:', e);
  }
  return [];
};

export const saveCustomDailySentence = (es, ar) => {
  saveBatchCustomDailySentences([{ es, ar }]);
};

export const saveBatchCustomDailySentences = (itemsList) => {
  try {
    if (!Array.isArray(itemsList) || itemsList.length === 0) return;

    const validItems = itemsList
      .map(item => ({
        es: (item.es || '').trim(),
        ar: (item.ar || item.es || '').trim()
      }))
      .filter(item => Boolean(item.es));

    if (validItems.length === 0) return;

    // 1. Unblock all new items from repite_removed_daily_sentences
    const newKeys = new Set(validItems.map(i => i.es.toLowerCase()));
    try {
      const savedRemoved = localStorage.getItem('repite_removed_daily_sentences');
      if (savedRemoved) {
        let removed = JSON.parse(savedRemoved);
        removed = removed.filter(key => !newKeys.has((key || '').toLowerCase()));
        localStorage.setItem('repite_removed_daily_sentences', JSON.stringify(removed));
      }
    } catch {}

    // 2. Add to repite_custom_daily_sentences
    const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
    let customDaily = savedDaily ? JSON.parse(savedDaily) : [];
    customDaily = customDaily.filter(s => !newKeys.has((s.es || '').toLowerCase()));
    customDaily = [...validItems, ...customDaily];
    localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(customDaily));

    // 3. Add to custom_mix_deck
    let customDecks = [];
    const savedDecks = localStorage.getItem('repite_custom_decks');
    if (savedDecks) customDecks = JSON.parse(savedDecks);

    let mixDeck = customDecks.find(d => d.id === 'custom_mix_deck' || d.title?.['ar-SA'] === 'mix' || d.title?.['ar-SA'] === 'مجموعة mix');
    if (!mixDeck) {
      mixDeck = {
        id: 'custom_mix_deck',
        title: { 'ar-SA': 'مجموعة mix', 'en-US': 'mix' },
        rawLevel: 'مجموعة الميكس',
        icon: '🔀',
        color: 'bg-purple-700',
        sentences: []
      };
      customDecks.unshift(mixDeck);
    }

    mixDeck.sentences = mixDeck.sentences.filter(s => !newKeys.has((s.es || '').toLowerCase()));
    mixDeck.sentences = [...validItems, ...mixDeck.sentences];

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));

    // Trigger update once
    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch (e) {
    console.error('Error saving batch custom daily sentences', e);
  }
};

export const removeDailySentence = (sentenceEs) => {
  try {
    const saved = localStorage.getItem('repite_removed_daily_sentences');
    let removed = saved ? JSON.parse(saved) : [];
    const textEs = (sentenceEs || '').trim().toLowerCase();
    if (textEs && !removed.includes(textEs)) {
      removed.push(textEs);
      localStorage.setItem('repite_removed_daily_sentences', JSON.stringify(removed));
      window.dispatchEvent(new Event('repite_decks_updated'));
    }
  } catch (e) {
    console.error('Error removing daily sentence', e);
  }
};

export const moveItemToMix = (sourceDeckId, item, itemIndexToRemove) => {
  try {
    let customDecks = [];
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) {
      customDecks = JSON.parse(saved);
    }

    // 1. Find or create the "mix" deck
    let mixDeck = customDecks.find(d => d.id === 'custom_mix_deck' || d.title?.['ar-SA'] === 'mix' || d.title?.['ar-SA'] === 'مجموعة mix');
    
    if (!mixDeck) {
      mixDeck = {
        id: 'custom_mix_deck',
        title: { 'ar-SA': 'مجموعة mix', 'en-US': 'mix' },
        rawLevel: 'مجموعة الميكس',
        icon: '🔀',
        color: 'bg-purple-700',
        sentences: []
      };
      customDecks.unshift(mixDeck);
    }

    // Deduplication check: verify item isn't already in mixDeck
    const textEs = (item.es || item.translation || '').trim().toLowerCase();
    
    const isDuplicateInMix = mixDeck.sentences.some(s => {
      const sEs = (s.es || s.translation || '').trim().toLowerCase();
      return sEs === textEs && textEs !== '';
    });

    if (!isDuplicateInMix) {
      mixDeck.sentences.unshift(item);
    }

    // 2. Remove duplicate items from mixDeck if any exist
    const seenEs = new Set();
    mixDeck.sentences = mixDeck.sentences.filter(s => {
      const key = (s.es || s.translation || '').trim().toLowerCase();
      if (!key) return true;
      if (seenEs.has(key)) return false;
      seenEs.add(key);
      return true;
    });

    // 3. Always register sentence as removed from daily deck / built-in decks
    if (textEs) {
      const saved = localStorage.getItem('repite_removed_daily_sentences');
      let removed = saved ? JSON.parse(saved) : [];
      if (!removed.includes(textEs)) {
        removed.push(textEs);
        localStorage.setItem('repite_removed_daily_sentences', JSON.stringify(removed));
      }
    }

    // 4. Delete item from source custom deck if sourceDeckId is custom
    if (sourceDeckId && String(sourceDeckId).startsWith('custom_')) {
      let srcDeck = customDecks.find(d => d.id === sourceDeckId);
      if (srcDeck && srcDeck.sentences && itemIndexToRemove !== undefined && itemIndexToRemove !== null) {
        srcDeck.sentences.splice(itemIndexToRemove, 1);
      }
    }

    // 5. Deduplicate source deck as well
    if (sourceDeckId) {
      let srcDeck = customDecks.find(d => d.id === sourceDeckId);
      if (srcDeck && srcDeck.sentences) {
        const seenSrc = new Set();
        srcDeck.sentences = srcDeck.sentences.filter(s => {
          const key = (s.es || s.translation || '').trim().toLowerCase();
          if (!key) return true;
          if (seenSrc.has(key)) return false;
          seenSrc.add(key);
          return true;
        });
      }
    }

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
    window.dispatchEvent(new Event('repite_decks_updated'));
    return { success: true, isDuplicate: isDuplicateInMix };
  } catch (e) {
    console.error('Error moving item to mix deck', e);
    return { success: false, error: e };
  }
};

export const updateItemInCustomDeck = (deckId, itemIndex, newAr, currentItem, deckObject) => {
  try {
    const saved = localStorage.getItem('repite_custom_decks');
    let customDecks = saved ? JSON.parse(saved) : [];
    let deck = customDecks.find(d => d.id === deckId);
    if (!deck && deckObject) {
      const targetTitle = (typeof deckObject.title === 'object' 
        ? (deckObject.title['ar-SA'] || deckObject.title['en-US'] || '')
        : String(deckObject.title || '')).trim().toLowerCase();
      deck = customDecks.find(d => {
        const ar = (d.title?.['ar-SA'] || '').trim().toLowerCase();
        const en = (d.title?.['en-US'] || '').trim().toLowerCase();
        return (ar && ar === targetTitle) || (en && en === targetTitle);
      });
    }

    const targetEs = (currentItem?.es || currentItem?.translation || '').trim().toLowerCase();

    if (deck && deck.sentences) {
      if (targetEs) {
        deck.sentences.forEach(s => {
          const sEs = (s.es || s.translation || '').trim().toLowerCase();
          if (sEs === targetEs) {
            s.ar = newAr;
            s.translation = newAr;
          }
        });
      } else if (itemIndex !== undefined && deck.sentences[itemIndex]) {
        deck.sentences[itemIndex].ar = newAr;
        deck.sentences[itemIndex].translation = newAr;
      }
      localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
      window.dispatchEvent(new Event('repite_decks_updated'));
    }

    // Also update in repite_custom_daily_sentences if present
    const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
    if (savedDaily && targetEs) {
      let customDaily = JSON.parse(savedDaily);
      let found = false;
      customDaily.forEach(s => {
        if ((s.es || '').trim().toLowerCase() === targetEs) {
          s.ar = newAr;
          s.translation = newAr;
          found = true;
        }
      });
      if (found) {
        localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(customDaily));
        window.dispatchEvent(new Event('repite_decks_updated'));
      }
    }
  } catch (e) {
    console.error('Error updating custom deck', e);
  }
};

const protectedLanguageWords = new Set(['español', 'inglés', 'francés', 'alemán', 'italiano', 'portugués', 'japonés', 'chino']);

export const getDeletedCards = () => {
  try {
    const saved = localStorage.getItem('repite_deleted_cards');
    if (saved) {
      const arr = JSON.parse(saved);
      const filtered = (Array.isArray(arr) ? arr : []).filter(item => {
        const lower = (item || '').toLowerCase().trim();
        const word = lower.includes(':::') ? lower.split(':::')[1] : lower;
        return !protectedLanguageWords.has(word);
      });
      return new Set(filtered);
    }
  } catch {}
  return new Set();
};

export const recordDeletedCard = (deckIdOrTitle, card, isGlobal = false) => {
  try {
    const es = (card?.es || card?.text || card?.translation || (typeof card === 'string' ? card : '')).trim().toLowerCase();
    if (!es || protectedLanguageWords.has(es)) return;
    const deletedSet = getDeletedCards();
    if (isGlobal || !deckIdOrTitle || deckIdOrTitle === 'global') {
      deletedSet.add(es);
    }
    if (deckIdOrTitle && deckIdOrTitle !== 'global') {
      const titleKey = (typeof deckIdOrTitle === 'object' 
        ? (deckIdOrTitle['ar-SA'] || deckIdOrTitle['en-US'] || '') 
        : String(deckIdOrTitle)).trim().toLowerCase();
      if (titleKey) {
        deletedSet.add(`${titleKey}:::${es}`);
      }
    }
    localStorage.setItem('repite_deleted_cards', JSON.stringify(Array.from(deletedSet)));
    localStorage.setItem('repite_last_local_change', new Date().toISOString());
  } catch (e) {
    console.error('Error recording deleted card', e);
  }
};

export const isCardDeleted = (card, deckIdOrTitle) => {
  try {
    const es = (card?.es || card?.text || card?.translation || (typeof card === 'string' ? card : '')).trim().toLowerCase();
    if (!es || protectedLanguageWords.has(es)) return false;
    const deletedSet = getDeletedCards();
    if (deletedSet.has(es)) return true;
    if (deckIdOrTitle) {
      const titleKey = (typeof deckIdOrTitle === 'object' 
        ? (deckIdOrTitle['ar-SA'] || deckIdOrTitle['en-US'] || '') 
        : String(deckIdOrTitle)).trim().toLowerCase();
      if (titleKey && deletedSet.has(`${titleKey}:::${es}`)) return true;
    }
  } catch {}
  return false;
};

export const restoreDeletedCard = (card, deckIdOrTitle) => {
  try {
    const es = (card?.es || card?.text || card?.translation || (typeof card === 'string' ? card : '')).trim().toLowerCase();
    if (!es) return;
    const deletedSet = getDeletedCards();
    deletedSet.delete(es);
    if (deckIdOrTitle) {
      const titleKey = (typeof deckIdOrTitle === 'object' 
        ? (deckIdOrTitle['ar-SA'] || deckIdOrTitle['en-US'] || '') 
        : String(deckIdOrTitle)).trim().toLowerCase();
      if (titleKey) {
        deletedSet.delete(`${titleKey}:::${es}`);
      }
    }
    localStorage.setItem('repite_deleted_cards', JSON.stringify(Array.from(deletedSet)));
  } catch {}
};

export const getDeletedDecks = () => {
  try {
    const saved = localStorage.getItem('repite_deleted_decks');
    if (saved) {
      const arr = JSON.parse(saved);
      return new Set(Array.isArray(arr) ? arr.map(x => String(x).trim().toLowerCase()) : []);
    }
  } catch {}
  return new Set();
};

export const recordDeletedDeck = (deckOrId) => {
  try {
    const set = getDeletedDecks();
    if (typeof deckOrId === 'object' && deckOrId) {
      if (deckOrId.id) set.add(String(deckOrId.id).trim().toLowerCase());
      const ar = deckOrId.title?.['ar-SA'];
      const en = deckOrId.title?.['en-US'];
      const raw = typeof deckOrId.title === 'string' ? deckOrId.title : '';
      if (ar) set.add(ar.trim().toLowerCase());
      if (en) set.add(en.trim().toLowerCase());
      if (raw) set.add(raw.trim().toLowerCase());
    } else if (deckOrId) {
      set.add(String(deckOrId).trim().toLowerCase());
    }
    localStorage.setItem('repite_deleted_decks', JSON.stringify(Array.from(set)));
    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch (e) {
    console.error('Error recording deleted deck:', e);
  }
};

export const isDeckDeleted = (deckOrId) => {
  try {
    const set = getDeletedDecks();
    if (set.size === 0) return false;
    if (typeof deckOrId === 'object' && deckOrId) {
      if (deckOrId.id && set.has(String(deckOrId.id).trim().toLowerCase())) return true;
      const ar = deckOrId.title?.['ar-SA'];
      const en = deckOrId.title?.['en-US'];
      const raw = typeof deckOrId.title === 'string' ? deckOrId.title : '';
      if (ar && set.has(ar.trim().toLowerCase())) return true;
      if (en && set.has(en.trim().toLowerCase())) return true;
      if (raw && set.has(raw.trim().toLowerCase())) return true;
    } else if (deckOrId) {
      if (set.has(String(deckOrId).trim().toLowerCase())) return true;
    }
  } catch {}
  return false;
};

export const restoreDeletedDeck = (deckOrId) => {
  try {
    const set = getDeletedDecks();
    if (typeof deckOrId === 'object' && deckOrId) {
      if (deckOrId.id) set.delete(String(deckOrId.id).trim().toLowerCase());
      const ar = deckOrId.title?.['ar-SA'];
      const en = deckOrId.title?.['en-US'];
      const raw = typeof deckOrId.title === 'string' ? deckOrId.title : '';
      if (ar) set.delete(ar.trim().toLowerCase());
      if (en) set.delete(en.trim().toLowerCase());
      if (raw) set.delete(raw.trim().toLowerCase());
    } else if (deckOrId) {
      set.delete(String(deckOrId).trim().toLowerCase());
    }
    localStorage.setItem('repite_deleted_decks', JSON.stringify(Array.from(set)));
    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch {}
};

export const deleteItemFromCustomDeck = (deckId, itemOrIndex, maybeIndex, deckObject) => {
  try {
    let customDecks = [];
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) customDecks = JSON.parse(saved);

    const card = typeof itemOrIndex === 'object' ? itemOrIndex : (deckObject?.sentences?.[itemOrIndex] || null);
    const index = typeof itemOrIndex === 'number' ? itemOrIndex : (typeof maybeIndex === 'number' ? maybeIndex : null);
    
    const targetEs = (card?.es || card?.text || card?.translation || '').trim().toLowerCase();

    // 1. Record card as permanently deleted
    if (targetEs) {
      recordDeletedCard(deckId, card);
      if (deckObject?.title) {
        recordDeletedCard(deckObject.title, card);
      }
    }

    // 2. Find deck in customDecks (by ID or by Title match)
    let deck = customDecks.find(d => d.id === deckId);
    if (!deck && deckObject) {
      const targetTitle = (typeof deckObject.title === 'object' 
        ? (deckObject.title['ar-SA'] || deckObject.title['en-US'] || '')
        : String(deckObject.title || '')).trim().toLowerCase();
      
      deck = customDecks.find(d => {
        const ar = (d.title?.['ar-SA'] || '').trim().toLowerCase();
        const en = (d.title?.['en-US'] || '').trim().toLowerCase();
        return (ar && ar === targetTitle) || (en && en === targetTitle);
      });
    }

    if (deck && deck.sentences) {
      if (targetEs) {
        // Filter out all duplicate instances matching this Spanish text
        deck.sentences = deck.sentences.filter(s => {
          const sEs = (s.es || s.text || s.translation || '').trim().toLowerCase();
          return sEs !== targetEs;
        });
      } else if (index !== null && index >= 0 && index < deck.sentences.length) {
        deck.sentences.splice(index, 1);
      }
      // Deduplicate remaining sentences
      const seen = new Set();
      deck.sentences = deck.sentences.filter(s => {
        const k = (s.es || s.text || s.translation || '').trim().toLowerCase();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    } else if (deckObject && deckObject.sentences) {
      // Deck wasn't in customDecks yet (it was built-in / library deck)
      // Save it into customDecks with the card removed
      const clonedSentences = [...deckObject.sentences];
      const filtered = clonedSentences.filter((s, idx) => {
        if (targetEs) {
          const sEs = (s.es || s.text || s.translation || '').trim().toLowerCase();
          return sEs !== targetEs;
        }
        return idx !== index;
      });
      // Deduplicate
      const seen = new Set();
      const deduped = filtered.filter(s => {
        const k = (s.es || s.text || s.translation || '').trim().toLowerCase();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      
      const newCustomDeck = {
        ...deckObject,
        id: deckId || ('custom_' + Date.now().toString()),
        sentences: deduped
      };
      customDecks.unshift(newCustomDeck);
    }

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));

    // Also remove from repite_custom_daily_sentences if present
    if (targetEs) {
      const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
      if (savedDaily) {
        let daily = JSON.parse(savedDaily);
        daily = daily.filter(s => (s.es || s.text || '').trim().toLowerCase() !== targetEs);
        localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(daily));
      }
      // Also remove from repite_saved_custom_words if present
      const savedWords = localStorage.getItem('repite_saved_custom_words');
      if (savedWords) {
        let words = JSON.parse(savedWords);
        words = words.filter(w => (w.es || w.text || '').trim().toLowerCase() !== targetEs);
        localStorage.setItem('repite_saved_custom_words', JSON.stringify(words));
        window.dispatchEvent(new Event('repite_words_updated'));
      }
      // Also ensure it is recorded in repite_removed_daily_sentences
      const savedRemoved = localStorage.getItem('repite_removed_daily_sentences');
      let removedDaily = savedRemoved ? JSON.parse(savedRemoved) : [];
      if (!removedDaily.includes(targetEs)) {
        removedDaily.push(targetEs);
        localStorage.setItem('repite_removed_daily_sentences', JSON.stringify(removedDaily));
      }
    }

    window.dispatchEvent(new Event('repite_decks_updated'));
  } catch (e) {
    console.error('Error deleting from custom deck', e);
  }
};

export const saveBatchToCustomWords = (itemsList) => {
  try {
    if (!Array.isArray(itemsList) || itemsList.length === 0) return;
    itemsList.forEach(item => {
      saveWordToCustomWords(item.es, item.ar || item.translation);
    });
  } catch (e) {
    console.error('Error saving batch to custom words', e);
  }
};

export const saveCustomStory = (title, sentences) => {
  let customStories = [];
  try {
    const saved = localStorage.getItem('repite_custom_stories');
    if (saved) {
      customStories = JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading custom stories', e);
  }

  const newStory = {
    id: `custom_story_${Date.now()}`,
    title: { "ar-SA": title, "en-US": title },
    isStory: true,
    sentences: (sentences || []).map(s => ({ ...s, contentType: 'passage' }))
  };
  
  customStories.push(newStory);
  localStorage.setItem('repite_custom_stories', JSON.stringify(customStories));
  window.dispatchEvent(new Event('repite_stories_updated'));
};

export const getCustomStories = () => {
  try {
    const saved = localStorage.getItem('repite_custom_stories');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map(st => ({
        ...st,
        isStory: true,
        sentences: (st.sentences || []).map(s => ({ ...s, contentType: 'passage' }))
      }));
    }
  } catch (e) {
    console.error('Error loading custom stories', e);
  }
  return [];
};

export const hideItemTemporarily = (item) => {
  try {
    const textEs = (item.es || item.translation || '').trim().toLowerCase();
    if (!textEs) return;
    const saved = localStorage.getItem('repite_temporarily_hidden_sentences');
    let hidden = saved ? JSON.parse(saved) : [];
    if (!hidden.includes(textEs)) {
      hidden.push(textEs);
      localStorage.setItem('repite_temporarily_hidden_sentences', JSON.stringify(hidden));
    }
  } catch (e) {
    console.error('Error hiding item temporarily', e);
  }
};

export const unhideAllTemporarilyHidden = () => {
  try {
    const saved = localStorage.getItem('repite_temporarily_hidden_sentences');
    const count = saved ? JSON.parse(saved).length : 0;
    localStorage.removeItem('repite_temporarily_hidden_sentences');
    return count;
  } catch (e) {
    console.error('Error unhiding items', e);
    return 0;
  }
};


export const repairMissingTranslationsInDecks = () => {
  try {
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) {
      let decks = JSON.parse(saved);
      let changed = false;
      decks.forEach(deck => {
        if (deck.sentences) {
          deck.sentences.forEach(s => {
            const es = (s.es || s.sentence || s.text || '').trim().toLowerCase();
            // Auto-correct "tienen que escribir" translation if it was "-راسلوني"
            if (es === 'tienen que escribir' && ((s.ar && s.ar.includes('راسلوني')) || (s.translation && s.translation.includes('راسلوني')))) {
              s.ar = 'عليهم أن يكتبوا';
              s.translation = 'عليهم أن يكتبوا';
              changed = true;
            }
            if (!s.translation && s.ar) {
              s.translation = s.ar;
              changed = true;
            }
            if (!s.ar && s.translation) {
              s.ar = s.translation;
              changed = true;
            }
          });
        }
      });
      if (changed) {
        localStorage.setItem('repite_custom_decks', JSON.stringify(decks));
      }
    }

    // Also check repite_custom_daily_sentences
    const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
    if (savedDaily) {
      let daily = JSON.parse(savedDaily);
      let dailyChanged = false;
      daily.forEach(s => {
        const es = (s.es || s.sentence || s.text || '').trim().toLowerCase();
        if (es === 'tienen que escribir' && s.ar && s.ar.includes('راسلوني')) {
          s.ar = 'عليهم أن يكتبوا';
          s.translation = 'عليهم أن يكتبوا';
          dailyChanged = true;
        }
      });
      if (dailyChanged) {
        localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(daily));
      }
    }
  } catch {}
};


export const deleteDeckFromLocalStorage = (target) => {
  try {
    const id = typeof target === 'object' ? target?.id : target;
    const titleAr = typeof target === 'object' ? (target?.title?.['ar-SA'] || (typeof target?.title === 'string' ? target?.title : '')) : null;
    const titleEn = typeof target === 'object' ? (target?.title?.['en-US'] || '') : null;
    const titleStr = typeof target === 'string' ? target : null;

    // 1. Record as deleted in repite_deleted_decks
    recordDeletedDeck(target);

    // 2. Cascade delete from repite_custom_decks (all its words inside it)
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) {
      const decks = JSON.parse(saved);
      const filtered = decks.filter(d => {
        if (id && d.id === id) return false;
        const dAr = (d.title?.['ar-SA'] || (typeof d.title === 'string' ? d.title : '')).trim().toLowerCase();
        const dEn = (d.title?.['en-US'] || '').trim().toLowerCase();
        if (titleAr) {
          const t = titleAr.trim().toLowerCase();
          if (dAr === t || dEn === t) return false;
        }
        if (titleEn) {
          const t = titleEn.trim().toLowerCase();
          if (dAr === t || dEn === t) return false;
        }
        if (titleStr) {
          const t = titleStr.trim().toLowerCase();
          if (d.id === titleStr || dAr === t || dEn === t) return false;
        }
        return true;
      });
      localStorage.setItem('repite_custom_decks', JSON.stringify(filtered));
    }

    // 3. Remove from repite_custom_stories if present
    const savedStories = localStorage.getItem('repite_custom_stories');
    if (savedStories) {
      const stories = JSON.parse(savedStories);
      const filteredStories = stories.filter(s => {
        if (id && s.id === id) return false;
        const sAr = (s.title?.['ar-SA'] || (typeof s.title === 'string' ? s.title : '')).trim().toLowerCase();
        const sEn = (s.title?.['en-US'] || '').trim().toLowerCase();
        if (titleAr) {
          const t = titleAr.trim().toLowerCase();
          if (sAr === t || sEn === t) return false;
        }
        if (titleEn) {
          const t = titleEn.trim().toLowerCase();
          if (sAr === t || sEn === t) return false;
        }
        if (titleStr) {
          const t = titleStr.trim().toLowerCase();
          if (s.id === titleStr || sAr === t || sEn === t) return false;
        }
        return true;
      });
      localStorage.setItem('repite_custom_stories', JSON.stringify(filteredStories));
    }

    window.dispatchEvent(new Event('repite_decks_updated'));
    window.dispatchEvent(new Event('repite_words_updated'));
    window.dispatchEvent(new Event('repite_stories_updated'));
  } catch (e) {
    console.error('Error deleting deck locally:', e);
  }
};

/**
 * Saves a full sentence (example / story line) into a sentence deck, so it lands
 * in the «الجمل» tab instead of «الكلمات». Mirrors saveWordToDeck but writes
 * contentType:'sentence' and never sets savedFromStory (which the sentence
 * classifier treats as a word).
 */
export const saveSentenceToDeck = (deckTitle, sentenceEs, translationAr) => {
  try {
    const cleanEs = (sentenceEs || '').trim();
    const cleanAr = (translationAr || '').trim() || 'بدون ترجمة';
    if (!cleanEs) return null;

    let customDecks = [];
    const saved = localStorage.getItem('repite_custom_decks');
    if (saved) customDecks = JSON.parse(saved);
    if (!Array.isArray(customDecks)) customDecks = [];

    const titleStr =
      (typeof deckTitle === 'object'
        ? deckTitle['ar-SA'] || deckTitle['en-US'] || 'جمل للمراجعة'
        : deckTitle) || 'جمل للمراجعة';
    const cleanTitle = titleStr.trim();

    restoreDeletedDeck(cleanTitle);

    let deck = customDecks.find((d) => {
      const ar = d.title?.['ar-SA'];
      const en = d.title?.['en-US'];
      const raw = typeof d.title === 'string' ? d.title : null;
      return (
        (ar && ar.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
        (en && en.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
        (raw && raw.trim().toLowerCase() === cleanTitle.toLowerCase()) ||
        d.id === cleanTitle
      );
    });

    const newItem = {
      es: cleanEs,
      ar: cleanAr,
      text: cleanEs,
      translation: cleanAr,
      category: cleanTitle,
      contentType: 'sentence',
      type: 'sentences',
    };

    if (deck) {
      deck.type = 'sentences';
      deck.isWordDeck = false;
      deck.isStoryWordsDeck = false;
      if (!deck.sentences) deck.sentences = [];
      deck.sentences = deck.sentences.filter(
        (s) => (s.es || s.text || '').trim().toLowerCase() !== cleanEs.toLowerCase()
      );
      deck.sentences.unshift(newItem);
      if (deck.id) restoreDeletedDeck(deck.id);
      restoreDeletedDeck(deck);
    } else {
      deck = {
        id: 'custom_' + Date.now().toString(),
        title: { 'ar-SA': cleanTitle, 'en-US': cleanTitle },
        rawLevel: 'مجموعة الجمل',
        icon: '💬',
        color: 'bg-sky-700',
        isCustomDeck: true,
        isBuiltin: false,
        type: 'sentences',
        isSentenceDeck: true,
        sentences: [newItem],
      };
      customDecks.unshift(deck);
      restoreDeletedDeck(deck);
    }

    restoreDeletedCard(cleanEs, cleanTitle);

    localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));
    window.dispatchEvent(new Event('repite_decks_updated'));
    window.dispatchEvent(new Event('repite_words_updated'));
    return cleanTitle;
  } catch (e) {
    console.error('Error saving sentence to deck:', e);
    return null;
  }
};

