const fs = require('fs');

const customDecks = [
  {
    id: 'custom_123',
    title: { 'ar-SA': 'Qué Question', 'en-US': 'Qué Question' },
    sentences: [
      { es: 'card1', text: 'card1', contentType: 'word' }
    ]
  }
];

let targetDeck = customDecks.find(d => d.id === 'custom_123');
const newItem = { es: 'motivó', text: 'motivó', contentType: 'word' };

targetDeck.sentences = targetDeck.sentences.filter(w => (w.es || w.text || '').trim().toLowerCase() !== newItem.es.toLowerCase());
targetDeck.sentences.unshift(newItem);

console.log(JSON.stringify(customDecks, null, 2));
