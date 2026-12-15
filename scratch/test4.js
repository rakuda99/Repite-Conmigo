const fs = require('fs');

const determineContentType = (text, category = '') => {
  const cat = typeof category === 'string' 
    ? category 
    : (category?.['ar-SA'] || category?.['en-US'] || '');
  const trimmedText = (text || '').trim();
  if (!trimmedText) return 'word';
  const cleanText = trimmedText.replace(/[🔴🟢⚪⚫!¡?¿.,;:"'()[\]{}«»]/g, ' ').trim();
  const words = cleanText.split(/\s+/).filter(Boolean);
  if (words.length > 25 || (trimmedText.match(/[.?!]/g) || []).length >= 3) {
    return 'passage';
  }
  if (trimmedText.includes('?') || trimmedText.includes('¿')) {
    return 'sentence';
  }
  if ((trimmedText.includes('!') || trimmedText.includes('¡')) && words.length >= 2) {
    return 'sentence';
  }
  if (trimmedText.includes('.') && words.length >= 2) {
    return 'sentence';
  }
  if (words.length <= 1) {
    return 'word';
  }
  return 'sentence';
};

const isWord = (item, deckTitle) => {
  if (!item) return false;
  const isExcluded = ["الكلمات المختارة", "my words"].includes((deckTitle || '').trim().toLowerCase());
  if (isExcluded) return false;
  if (item.contentType === 'word') return true;
  return false;
};

const customDecks = [
  {
    id: 'custom_123',
    title: { 'ar-SA': 'Qué Question', 'en-US': 'Qué Question' },
    sentences: [
      { text: '¿Qué te motivó?', contentType: 'sentence' },
      { text: '¿Qué?', contentType: 'sentence' }
    ]
  }
];

let targetDeck = customDecks[0];
const newItem = { es: 'motivó', text: 'motivó', contentType: 'word' };
targetDeck.sentences = targetDeck.sentences.filter(w => (w.es || w.text || '').trim().toLowerCase() !== newItem.es.toLowerCase());
targetDeck.sentences.unshift(newItem);

// Now simulate useDecks
const cleanCustomDecks = (decks) => {
  return decks.map(d => {
    const title = 'Qué Question';
    const sanitizedSentences = (d.sentences || []).map(s => {
      const text = s.es || s.translation || s.text || '';
      return {
        ...s,
        contentType: determineContentType(text, title)
      };
    });
    return { ...d, sentences: sanitizedSentences };
  });
};

const cleaned = cleanCustomDecks(customDecks);
const mergedDeck = cleaned[0];

// Now simulate DeckListPage filtering
const filterPredicate = (s) => isWord(s, 'Qué Question');
const deckListFiltered = mergedDeck.sentences.filter(filterPredicate);

console.log("DeckListPage count:", deckListFiltered.length);

// Now simulate LearningPage filtering
let result = (mergedDeck.sentences || []).filter(s => true); // no deleted
result = result.filter(filterPredicate); // Wait! Is filterPredicate applied in LearningPage?!

console.log("LearningPage count (if applied):", result.length);

// Wait! Does getFilteredDeck apply wordsPredicate BEFORE passing to LearningPage?!
const getFilteredDeck = (deck) => {
  if (filterPredicate && deck.sentences) {
    return { ...deck, sentences: deck.sentences.filter(filterPredicate) };
  }
  return deck;
};

const learningDeck = getFilteredDeck(mergedDeck);
console.log("learningDeck count:", learningDeck.sentences.length);
console.log("learningDeck items:", learningDeck.sentences);
