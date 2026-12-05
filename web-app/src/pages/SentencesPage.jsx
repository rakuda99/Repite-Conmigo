import React, { useState, useEffect } from 'react';
import { DeckListPage } from './DeckListPage';
import libraryData from '../library.json';
import { isSentence } from '../logic/wordClassifier';

// Get the fixed initial pool of 186 daily sentences
const getInitialDailyPool = () => {
  const pool = [];
  for (const deck of libraryData) {
    if (deck.sentences) {
      for (const s of deck.sentences) {
        pool.push(s);
        if (pool.length === 186) return pool;
      }
    }
  }
  return pool;
};

const initialDailyPool = getInitialDailyPool();

/* Library entries occasionally carry English headings (e.g. "Ser: Conjugation")
   instead of a real sentence. They break study, examples and translation. */
const NON_CONTENT = /\b(conjugation|grammar|vocabulary|lesson|tense|example|translate|meaning|verbs?|nouns?|adjectives?)\b/i;
const isUsableSentence = (s) => {
  const es = (s?.es || s?.text || '').trim();
  const ar = (s?.ar || s?.translation || '').trim();
  if (!es || !ar) return false;
  if (NON_CONTENT.test(es)) return false;
  if (/^[^a-záéíóúüñ]*$/i.test(es)) return false; // no Spanish letters at all
  return true;
};

const collectDailySentences = () => {
  let customAdded = [];
  try {
    const savedCustom = localStorage.getItem('repite_custom_daily_sentences');
    if (savedCustom) customAdded = JSON.parse(savedCustom);
  } catch (e) {}

  let removedList = [];
  try {
    const saved = localStorage.getItem('repite_removed_daily_sentences');
    if (saved) removedList = JSON.parse(saved);
  } catch (e) {}

  const poolFiltered = initialDailyPool.filter(s => {
    const textEs = (s.es || s.translation || '').trim().toLowerCase();
    return !removedList.includes(textEs);
  });

  return [...customAdded, ...poolFiltered].filter(s => isSentence(s, 'الجمل اليوميه')).filter(isUsableSentence);
};

const sentencesPredicate = (s, deckTitle = '') => isSentence(s, deckTitle);

export const SentencesPage = () => {
  const [dailySentences, setDailySentences] = useState(collectDailySentences);

  useEffect(() => {
    const handleUpdate = () => {
      setDailySentences(collectDailySentences());
    };
    window.addEventListener('repite_decks_updated', handleUpdate);
    return () => window.removeEventListener('repite_decks_updated', handleUpdate);
  }, []);

  const dailyDeck = {
    id: 'daily_sentences_main',
    title: { 'ar-SA': 'الجمل اليوميه', 'en-US': 'Daily Sentences' },
    rawLevel: 'تعبيرات مستخدمة بكثرة',
    icon: '🗣️',
    color: 'bg-slate-900',
    isDailyDeck: true,
    sentences: dailySentences
  };

  const validDecks = libraryData.filter(d => d.sentences && d.sentences.length > 0);

  const sentencesDecks = [
    dailyDeck,
    ...validDecks.map(deck => {
      const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || '';
      const filteredSentences = deck.sentences.filter(s => isSentence(s, title));
      return { ...deck, sentences: filteredSentences };
    }).filter(deck => deck.sentences.length > 0)
  ];

  return <DeckListPage pageTitle="مجموعات الجمل" decks={sentencesDecks} filterPredicate={sentencesPredicate} />;
};
