import React, { useState, useEffect } from 'react';
import { DeckListPage } from './DeckListPage';
import libraryData from '../library.json';
import { isWord } from '../logic/wordClassifier';
import { getSavedCustomWords, saveWordToCustomWords } from '../logic/storage';
import { translateSpanishWord } from '../logic/wordTranslator';
import { Plus, X, Wand2, Loader2, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const validDecks = libraryData.filter(d => d.sentences && d.sentences.length > 0);

const wordsPredicate = (s, deckTitle = '') => isWord(s, deckTitle);

// Filter each deck to only contain words (1-2 words in Spanish or numbers)
const wordsDecks = validDecks.map(deck => {
  const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || '';
  const filteredSentences = deck.sentences.filter(s => isWord(s, title));
  return { ...deck, sentences: filteredSentences };
}).filter(deck => deck.sentences.length > 0).slice(0, 15);

export const WordsPage = () => {
  const [customWords, setCustomWords] = useState(() => getSavedCustomWords());
  const [showAddModal, setShowAddModal] = useState(false);
  const [wordEs, setWordEs] = useState('');
  const [wordAr, setWordAr] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const handleUpdate = () => {
      setCustomWords(getSavedCustomWords());
    };
    window.addEventListener('repite_words_updated', handleUpdate);
    window.addEventListener('repite_decks_updated', handleUpdate);
    return () => {
      window.removeEventListener('repite_words_updated', handleUpdate);
      window.removeEventListener('repite_decks_updated', handleUpdate);
    };
  }, []);

  const handleQuickTranslate = async () => {
    const cleanEs = wordEs.trim();
    if (!cleanEs) {
      alert('يرجى إدخال الكلمة بالإسبانية أولاً.');
      return;
    }
    setIsTranslating(true);
    try {
      const trans = await translateSpanishWord(cleanEs);
      if (trans && trans !== 'ترجمة غير متوفرة') {
        setWordAr(trans);
      } else {
        alert('تعذر جلب الترجمة تلقائياً، يرجى كتابتها يدوياً.');
      }
    } catch (e) {
      console.error(e);
      alert('خطأ أثناء الترجمة.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleAddWord = async (e) => {
    e?.preventDefault();
    const cleanEs = wordEs.trim();
    let cleanAr = wordAr.trim();

    if (!cleanEs) {
      alert('الرجاء إدخال الكلمة بالإسبانية.');
      return;
    }

    if (!cleanAr) {
      setIsTranslating(true);
      try {
        const trans = await translateSpanishWord(cleanEs);
        if (trans && trans !== 'ترجمة غير متوفرة') {
          cleanAr = trans;
          setWordAr(trans);
        }
      } catch (e) {}
      setIsTranslating(false);
    }

    saveWordToCustomWords(cleanEs, cleanAr || cleanEs);
    setWordEs('');
    setWordAr('');
    setShowAddModal(false);
    setCustomWords(getSavedCustomWords());
  };

  const mainWordsDeck = {
    id: 'custom_words_main',
    title: { 'ar-SA': 'مجموعة الكلمات', 'en-US': 'My Words' },
    rawLevel: 'الكلمات المحفوظة والمضافة',
    icon: '📚',
    color: 'bg-emerald-800',
    isMainWordsDeck: true,
    isDailyDeck: true,
    sentences: customWords
  };

  const allWordsDecks = [
    mainWordsDeck,
    ...wordsDecks
  ];

  const headerActionButton = (
    <div style={{ display: 'flex', gap: '10px', width: '100%', marginBottom: '12px' }} dir="rtl">
      <button
        onClick={() => setShowAddModal(true)}
        style={{
          width: '100%',
          padding: '14px 20px',
          backgroundColor: '#10b981',
          color: 'white',
          border: 'none',
          borderRadius: '16px',
          cursor: 'pointer',
          fontWeight: 'bold',
          fontSize: '1.05rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          boxShadow: '0 4px 0 #059669',
          transition: 'all 0.15s ease'
        }}
      >
        <Plus size={22} />
        <span>+ إضافة كلمة جديدة إلى مجموعة الكلمات ({customWords.length})</span>
      </button>
    </div>
  );

  return (
    <>
      <DeckListPage 
        key={`words_${customWords.length}`} 
        pageTitle="مجموعات الكلمات" 
        decks={allWordsDecks} 
        filterPredicate={wordsPredicate}
        headerAction={headerActionButton}
      />

      {/* Add Word Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div 
            className="modal-overlay" 
            onClick={() => setShowAddModal(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              backdropFilter: 'blur(4px)',
              padding: '16px'
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={e => e.stopPropagation()}
              dir="rtl"
              style={{
                backgroundColor: '#131f24',
                border: '2px solid #2a3f4a',
                borderRadius: '24px',
                padding: '24px',
                width: '100%',
                maxWidth: '460px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                color: 'white'
              }}
            >
              {/* Modal Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#10b981'
                  }}>
                    <BookOpen size={22} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold' }}>إضافة كلمة جديدة</h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>إلى مجموعة الكلمات الرئيسية</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: '8px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleAddWord}>
                {/* Spanish Word */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 'bold', marginBottom: '8px', color: '#e2e8f0' }}>
                    الكلمة بالإسبانية (Palabra):
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      dir="ltr"
                      value={wordEs}
                      onChange={e => setWordEs(e.target.value)}
                      placeholder="مثال: libro , gracias , ventana"
                      autoFocus
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        backgroundColor: '#1e293b',
                        border: '1.5px solid #334155',
                        borderRadius: '14px',
                        color: 'white',
                        fontSize: '1.1rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                {/* Quick Translate Button */}
                <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '16px' }}>
                  <button
                    type="button"
                    onClick={handleQuickTranslate}
                    disabled={isTranslating || !wordEs.trim()}
                    style={{
                      padding: '8px 14px',
                      backgroundColor: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      borderRadius: '12px',
                      cursor: (isTranslating || !wordEs.trim()) ? 'not-allowed' : 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      opacity: (isTranslating || !wordEs.trim()) ? 0.6 : 1
                    }}
                  >
                    {isTranslating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
                    <span>ترجمة سحرية تلقائية</span>
                  </button>
                </div>

                {/* Arabic Translation */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: 'bold', marginBottom: '8px', color: '#e2e8f0' }}>
                    الترجمة بالعربية (Traducción):
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={wordAr}
                    onChange={e => setWordAr(e.target.value)}
                    placeholder="مثال: كتاب ، شكراً ، نافذة"
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      backgroundColor: '#1e293b',
                      border: '1.5px solid #334155',
                      borderRadius: '14px',
                      color: 'white',
                      fontSize: '1.1rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Submit & Cancel Actions */}
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    type="submit"
                    disabled={isTranslating}
                    style={{
                      flex: 2,
                      padding: '14px',
                      backgroundColor: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '16px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '1.05rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 0 #059669'
                    }}
                  >
                    <Plus size={20} />
                    <span>حفظ في مجموعة الكلمات ⭐</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{
                      flex: 1,
                      padding: '14px',
                      backgroundColor: '#334155',
                      color: '#cbd5e1',
                      border: 'none',
                      borderRadius: '16px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '1rem'
                    }}
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

