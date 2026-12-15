function determineContentType(text, category = '') {
  const cat = typeof category === 'string' 
    ? category 
    : (category?.['ar-SA'] || category?.['en-US'] || '');

  const trimmedText = (text || '').trim();
  if (!trimmedText) return 'word';

  const cleanText = trimmedText.replace(/[🔴🟢⚪⚫!¡?¿.,;:"'()[\]{}«»]/g, ' ').trim();
  const words = cleanText.split(/\\s+/).filter(Boolean);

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
}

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
const filtered = cleaned[0].sentences.filter(s => s.contentType === 'word');

console.log("Filtered count:", filtered.length);
console.log("Filtered items:", filtered);
