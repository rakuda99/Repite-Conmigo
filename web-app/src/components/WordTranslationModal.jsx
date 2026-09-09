import React from 'react';
import { Volume2, Star, X, Loader2 } from 'lucide-react';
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
  if (!isOpen) return null;

  const displayTitle = typeof deckTitle === 'object' 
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
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            width: '90%',
            maxWidth: '440px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '2px solid rgba(28, 176, 246, 0.25)',
            textAlign: 'center',
            direction: 'rtl'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 'bold' }}>
              ترجمة ونطق الكلمة 📖
            </span>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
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
          <div style={{ direction: 'ltr', margin: '12px 0 16px' }}>
            <h1 style={{ 
              fontSize: '2.4rem', 
              color: '#0284c7', 
              margin: 0, 
              fontWeight: '900',
              letterSpacing: '0.5px'
            }}>
              {word}
            </h1>
          </div>

          {/* Translation Box (Arabic) */}
          <div style={{
            backgroundColor: '#f8fafc',
            border: '1.5px solid #e2e8f0',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            minHeight: '64px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {isLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0284c7' }}>
                <Loader2 size={20} className="animate-spin" />
                <span style={{ fontSize: '1rem', fontWeight: 'bold' }}>جاري الترجمة...</span>
              </div>
            ) : (
              <h2 style={{ 
                margin: 0, 
                fontSize: '1.6rem', 
                color: '#16a34a', 
                fontWeight: 'bold' 
              }}>
                {translation || 'ترجمة غير متوفرة'}
              </h2>
            )}
          </div>

          {/* Pronunciation Buttons */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <button
              onClick={onPlayNormal}
              style={{
                flex: 1,
                padding: '12px 8px',
                backgroundColor: '#0284c7',
                color: 'white',
                border: 'none',
                borderRadius: '14px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 4px 0 #0369a1'
              }}
            >
              <Volume2 size={20} />
              نطق عادي
            </button>

            <button
              onClick={onPlaySlow}
              style={{
                flex: 1,
                padding: '12px 8px',
                backgroundColor: '#f97316',
                color: 'white',
                border: 'none',
                borderRadius: '14px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 4px 0 #c2410c'
              }}
            >
              <span style={{ fontSize: '1.2rem' }}>🐢</span>
              نطق بطيء
            </button>
          </div>

          {/* Save Button */}
          <button
            onClick={onSaveWord}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: '#16a34a',
              color: 'white',
              border: 'none',
              borderRadius: '16px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '1.1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              boxShadow: '0 4px 0 #15803d',
              marginBottom: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={20} fill="white" />
              <span>حفظ إلى مجموعة الكلمات ⭐</span>
            </div>
            <span style={{ fontSize: '0.85rem', opacity: 0.95 }}>
              إضافة الكلمة للمراجعة في تبويب الكلمات 📚
            </span>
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
              fontSize: '0.95rem',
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
