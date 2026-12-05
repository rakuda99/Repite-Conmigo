import React, { useState, useEffect } from 'react';
import { Volume2, Star, X, Loader2, Edit3, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const WordTranslationModal = ({
  isOpen,
  word,
  translation,
  isLoading,
  deckTitle,
  onClose,
  onPlayNormal,
  onPlaySlow,
  onSaveWord
}) => {
  const [localTranslation, setLocalTranslation] = useState('');
  const [isFetchingLocal, setIsFetchingLocal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  // Combined fetch and lookup logic
  useEffect(() => {
    if (isOpen && word) {
      let initialTrans = translation;
      
      // If we don't have a valid translation, try finding it
      if (!initialTrans || initialTrans === 'ترجمة غير متوفرة') {
        let found = null;
        
        // 1. Context / Deck Lookup
        try {
          const wordKey = String(word || '').trim().toLowerCase();
          // Check our quick local cache first
          const cache = JSON.parse(localStorage.getItem('repite_local_translations_cache') || '{}');
          if (cache[wordKey]) {
            found = cache[wordKey];
          }
          
          if (!found) {
            const customDecks = JSON.parse(localStorage.getItem('repite_custom_decks') || '[]');
            for (const deck of customDecks) {
              if (deck.sentences) {
                const match = deck.sentences.find(s => (s.es || s.text || '').trim().toLowerCase() === wordKey);
                if (match && match.ar && match.ar !== 'ترجمة غير متوفرة') {
                  found = match.ar;
                  // Store in cache for faster lookup next time
                  cache[wordKey] = match.ar;
                  localStorage.setItem('repite_local_translations_cache', JSON.stringify(cache));
                  break;
                }
              }
            }
          }
        } catch (e) {
          console.error('Error reading local decks/cache', e);
        }

        if (found) {
          setLocalTranslation(found);
        } else {
          // 2. Free Translation Fallback (MyMemory API)
          setIsFetchingLocal(true);
          fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=es|ar`)
            .then(res => res.json())
            .then(data => {
              const fetchedTrans = data.responseData?.translatedText;
              if (fetchedTrans && !fetchedTrans.includes('MYMEMORY')) {
                setLocalTranslation(fetchedTrans);
                // Save it locally to be available offline
                try {
                  const cache = JSON.parse(localStorage.getItem('repite_local_translations_cache') || '{}');
                  cache[word.toLowerCase()] = fetchedTrans;
                  localStorage.setItem('repite_local_translations_cache', JSON.stringify(cache));
                } catch(e) {}
              } else {
                setLocalTranslation('ترجمة غير متوفرة');
              }
            })
            .catch(() => setLocalTranslation('ترجمة غير متوفرة'))
            .finally(() => setIsFetchingLocal(false));
        }
      } else {
        setLocalTranslation(initialTrans);
      }
    } else {
      setIsEditing(false);
    }
  }, [isOpen, word, translation]);

  const handleSaveEdit = () => {
    const newVal = editValue.trim() || 'ترجمة غير متوفرة';
    setLocalTranslation(newVal);
    setIsEditing(false);
    try {
      const wordKey = String(word || '').trim().toLowerCase();
      const cache = JSON.parse(localStorage.getItem('repite_local_translations_cache') || '{}');
      cache[wordKey] = newVal;
      localStorage.setItem('repite_local_translations_cache', JSON.stringify(cache));
    } catch(e) {}
  };

  if (!isOpen) return null;

  const displayTitle = typeof deckTitle === 'object' && deckTitle !== null
    ? (deckTitle['ar-SA'] || deckTitle['en-US'] || 'المجموعة الحالية')
    : (deckTitle || 'المجموعة الحالية');

  return (
    <AnimatePresence>
      <div 
        className="modal-overlay" 
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(4px)'
        }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ duration: 0.2 }}
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: '#1e3a29', // Dark design matching the requested style
            borderRadius: '24px',
            padding: '20px 18px',
            width: '92%',
            maxWidth: '420px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.1)',
            textAlign: 'center',
            direction: 'rtl',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '1rem', color: '#cbd5e1', fontWeight: 'bold' }}>
              ترجمة ونطق الكلمة
            </span>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#cbd5e1',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Word Display (Spanish) */}
          <div style={{ direction: 'ltr', margin: '8px 0 16px', overflowWrap: 'break-word', wordBreak: 'break-word' }}>
            <h1 style={{ 
              fontSize: (word && word.length > 14) ? '1.7rem' : (word && word.length > 10) ? '2.0rem' : (word && word.length > 7) ? '2.3rem' : '2.6rem', 
              color: '#38bdf8', 
              margin: 0, 
              fontWeight: '900',
              letterSpacing: '0.5px',
              textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              lineHeight: 1.25,
              wordBreak: 'break-word'
            }}>
              {word}
            </h1>
          </div>

          {/* Translation Box (Arabic) */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '14px 44px 14px 44px',
            marginBottom: '20px',
            minHeight: '72px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            overflowWrap: 'break-word',
            wordBreak: 'break-word'
          }}>
            {(isLoading || isFetchingLocal) ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16a34a' }}>
                <Loader2 size={24} className="animate-spin" />
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>جاري الترجمة...</span>
              </div>
            ) : isEditing ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                <input 
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '2px solid #16a34a',
                    fontSize: '1.4rem',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    color: '#16a34a',
                    outline: 'none',
                    direction: 'rtl'
                  }}
                />
                <button 
                  onClick={handleSaveEdit}
                  style={{
                    background: '#16a34a',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Check size={20} />
                </button>
              </div>
            ) : (
              <>
                <h2 style={{ 
                  margin: 0, 
                  fontSize: (localTranslation && localTranslation.length > 20) ? '1.25rem' : (localTranslation && localTranslation.length > 12) ? '1.45rem' : '1.7rem', 
                  color: '#16a34a', 
                  fontWeight: '900',
                  lineHeight: '1.35',
                  textAlign: 'center',
                  wordBreak: 'break-word'
                }}>
                  {localTranslation || 'ترجمة غير متوفرة'}
                </h2>
                <button
                  onClick={() => { 
                    setIsEditing(true); 
                    setEditValue(localTranslation !== 'ترجمة غير متوفرة' ? localTranslation : ''); 
                  }}
                  style={{
                    position: 'absolute',
                    left: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: '#f1f5f9',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    padding: '8px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s',
                    zIndex: 2
                  }}
                  title="تعديل الترجمة"
                >
                  <Edit3 size={18} />
                </button>
              </>
            )}
          </div>

          {/* Pronunciation Buttons */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
            <button
              onClick={onPlayNormal}
              style={{
                flex: 1,
                padding: '14px 8px',
                backgroundColor: '#0ea5e9',
                color: 'white',
                border: 'none',
                borderRadius: '14px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '1.05rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 0 #0369a1'
              }}
            >
              <Volume2 size={22} />
              نطق عادي
            </button>

            <button
              onClick={onPlaySlow}
              style={{
                flex: 1,
                padding: '14px 8px',
                backgroundColor: '#f97316',
                color: 'white',
                border: 'none',
                borderRadius: '14px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '1.05rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 0 #c2410c'
              }}
            >
              <span style={{ fontSize: '1.3rem' }}>🐢</span>
              نطق بطيء
            </button>
          </div>

          {/* Save Button */}
          <button
            type="button"
            onClick={() => onSaveWord && onSaveWord(word, localTranslation)}
            style={{
              width: '100%',
              padding: '16px',
              backgroundColor: '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '16px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 4px 0 #15803d',
              marginBottom: '16px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={22} fill="white" />
              <span>حفظ للمراجعة ⭐</span>
            </div>
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '1.05rem',
              padding: '8px'
            }}
          >
            إغلاق
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
