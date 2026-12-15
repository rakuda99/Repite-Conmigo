const customDecks = [];

const saveWordToCustomWords = (word, translation, deckTitle, deckId) => {
  let targetDeck = null;
  if (deckId) {
    targetDeck = customDecks.find(d => d.id === deckId);
  }
  if (!targetDeck) {
    targetDeck = customDecks.find(d => 
      (d.title?.['ar-SA'] === deckTitle) || 
      (d.title?.['en-US'] === deckTitle) ||
      (d.title === deckTitle)
    );
  }

  const newItem = {
    id: 'word_' + Date.now() + '_' + Math.random().toString(36).substring(7),
    es: word, ar: translation, text: word, translation: translation,
    category: deckTitle, contentType: 'word'
  };

  if (!targetDeck) {
    targetDeck = {
      id: deckId || ('custom_' + Date.now().toString()),
      title: { 'ar-SA': deckTitle, 'en-US': deckTitle },
      sentences: [newItem],
      isCustomDeck: true
    };
    customDecks.unshift(targetDeck);
  } else {
    targetDeck.sentences = targetDeck.sentences.filter(w => (w.es || w.text || '').trim().toLowerCase() !== word.toLowerCase());
    targetDeck.sentences.unshift(newItem);
  }
};

saveWordToCustomWords('motivó', 'motivated', 'Qué Question', '2');
saveWordToCustomWords('habilidades', 'skills', 'Qué Question', '2');

console.log(JSON.stringify(customDecks, null, 2));
