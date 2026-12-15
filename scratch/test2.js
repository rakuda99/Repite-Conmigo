const { determineContentType } = require('./classifier.js');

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
