import React from 'react';
import { Star, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export const DeckCard = ({ title, totalCards, newCount, hardCount, reviewCount, onClick, isDailyDeck, onAddClick }) => {
  const isDaily = isDailyDeck || title === 'الجمل اليوميه' || title === 'الجمل اليومية';

  if (isDaily) {
    const total = (totalCards !== undefined && totalCards !== null) ? totalCards : 186;
    const rev = (reviewCount !== undefined && reviewCount !== null) ? Math.min(reviewCount, total) : 0;
    const n = (newCount !== undefined && newCount !== null) ? newCount : Math.max(0, total - rev);

    return (
      <motion.div 
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={onClick}
        style={{
          backgroundColor: '#181830',
          borderRadius: '20px',
          padding: '18px',
          marginBottom: '16px',
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          border: '1px solid rgba(255,255,255,0.1)',
          color: 'white',
          position: 'relative'
        }}
        dir="rtl"
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              backgroundColor: '#2d2d54',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px'
            }}>
              🗣️
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h3 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 'bold', color: '#ffffff' }}>الجمل اليوميه</h3>
                <span style={{ fontSize: '1.2rem' }}>💬</span>
              </div>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.95rem', color: '#fbbf24', fontWeight: 'bold' }}>
                بطاقة إجمالية {total}
              </p>
            </div>
          </div>

          <button 
            onClick={(e) => { e.stopPropagation(); if (onAddClick) onAddClick(); }}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
            }}
          >
            <Plus size={26} />
          </button>
        </div>

        {/* 2 Stats Boxes */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {/* Green Box: المخزن 2 (محفوظ) */}
          <div style={{
            backgroundColor: '#064e3b',
            border: '1px solid #059669',
            borderRadius: '14px',
            padding: '12px',
            textAlign: 'center',
            color: '#a7f3d0'
          }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '2px' }}>المخزن 2 (محفوظ)</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#ffffff' }}>مراجعة: {rev}</div>
          </div>

          {/* Blue Box: المخزن 1 (جديد) */}
          <div style={{
            backgroundColor: '#1e1b4b',
            border: '1px solid #4338ca',
            borderRadius: '14px',
            padding: '12px',
            textAlign: 'center',
            color: '#c7d2fe'
          }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '2px' }}>المخزن 1 (جديد)</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#ffffff' }}>جديد: {n}</div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="deck-card"
    >
      <div className="deck-card-header">
        <div>
          <h3 className="deck-title">{title}</h3>
          <p className="deck-subtitle">بطاقة {totalCards}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {onAddClick && (
            <button 
              onClick={(e) => { e.stopPropagation(); onAddClick(); }}
              title="إضافة ولصق بطاقات لهذه المجموعة"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)'
              }}
            >
              <Plus size={20} />
            </button>
          )}
          <button className="favorite-btn">
            <Star size={20} color="#9ca3af" />
          </button>
        </div>
      </div>
      
      <div className="deck-stats">
        <div className="stat-badge stat-new">
          <span>جديد:</span> <span>{newCount}</span>
        </div>
        <div className="stat-badge stat-hard">
          <span>صعب:</span> <span>{hardCount}</span>
        </div>
        <div className="stat-badge stat-review">
          <span>مراجعة:</span> <span>{reviewCount}</span>
        </div>
      </div>
    </motion.div>
  );
};
