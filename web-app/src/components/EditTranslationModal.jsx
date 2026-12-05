import React, { useState, useEffect } from 'react';
import { Edit3, X, Wand2, Flag, CheckCircle, Save, Eraser, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { translateSpanishWord } from '../logic/wordTranslator';

export function cleanTranslationArtifacts(text) {
  if (!text) return '';
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^(?:أولاً|ثانياً|ثالثاً|رابعاً|خامساً|سادساً|سابعاً|ثامناً|تاسعاً|عاشراً|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا)[\s:—–-]+/i, '');
  cleaned = cleaned.replace(/^[0-9٠-٩]+[\s.:—–)-]+\s*/, '');
  cleaned = cleaned.replace(/^[-–—•*#:]+\s*/, '');
  return cleaned.trim();
}

export const EditTranslationModal = ({
  isOpen,
  initialSpanish = '',
  initialArabic = '',
  onClose,
  onSave,
  onReportCard
}) => {
  const [spanishText, setSpanishText] = useState('');
  const [arabicText, setArabicText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isReported, setIsReported] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSpanishText((initialSpanish || '').replace(/🔴/g, '').trim());
      setArabicText((initialArabic || '').replace(/🔴/g, '').trim());
      setIsReported(false);
    }
  }, [isOpen, initialSpanish, initialArabic]);

  if (!isOpen) return null;

  const cleanedCandidate = cleanTranslationArtifacts(arabicText);
  const hasArtifacts = Boolean(cleanedCandidate && cleanedCandidate !== arabicText.trim());

  const handleClean = () => {
    if (cleanedCandidate) {
      setArabicText(cleanedCandidate);
    }
  };

  const handleAutoTranslate = async () => {
    if (!spanishText.trim() || isTranslating) return;
    setIsTranslating(true);
    try {
      const result = await translateSpanishWord(spanishText.trim());
      if (result && result !== 'ترجمة غير متوفرة') {
        setArabicText(cleanTranslationArtifacts(result));
      } else {
        alert('تعذر جلب الترجمة الذكية حالياً.');
      }
    } catch (e) {
      console.warn('Auto translate error:', e);
      alert('حدث خطأ أثناء الترجمة الذكية.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleReport = () => {
    if (onReportCard) {
      onReportCard(spanishText.trim(), 'خطأ في الترجمة أو صياغة البطاقة');
      setIsReported(true);
    }
  };

  const handleConfirmSave = () => {
    const finalSp = spanishText.trim();
    const finalAr = arabicText.trim();
    if (!finalSp || !finalAr) {
      alert('الرجاء التأكد من كتابة النص الإسباني والترجمة العربية.');
      return;
    }
    onSave(finalSp, finalAr);
    onClose();
  };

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
          zIndex: 10000,
          backdropFilter: 'blur(4px)',
          direction: 'rtl'
        }}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          transition={{ duration: 0.2 }}
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '24px',
            width: '92%',
            maxWidth: '480px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '2px solid rgba(2, 132, 199, 0.25)',
            textAlign: 'right'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ backgroundColor: '#e0f2fe', padding: '8px', borderRadius: '12px', color: '#0284c7', display: 'flex' }}>
                <Edit3 size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold', color: '#0f172a' }}>
                تعديل الترجمة والتنبيه ✏️
              </h3>
            </div>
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

          {/* Spanish Text Field */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>
              النص بالإسبانية 🇪🇸
            </label>
            <input
              type="text"
              value={spanishText}
              onChange={e => setSpanishText(e.target.value)}
              dir="ltr"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '2px solid #e2e8f0',
                fontSize: '1.15rem',
                fontWeight: '600',
                color: '#0284c7',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              placeholder="Escribe el texto en español..."
            />
          </div>

          {/* Arabic Translation Field */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '6px' }}>
              الترجمة بالعربية 🇸🇦
            </label>
            <input
              type="text"
              value={arabicText}
              onChange={e => setArabicText(e.target.value)}
              dir="rtl"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '2px solid #e2e8f0',
                fontSize: '1.15rem',
                fontWeight: '600',
                color: '#16a34a',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              placeholder="اكتب الترجمة العربية الصحيحة..."
            />
          </div>

          {/* Action Tools Row */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            {hasArtifacts && (
              <button
                type="button"
                onClick={handleClean}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  backgroundColor: '#fef3c7',
                  color: '#b45309',
                  border: '1px solid #fde68a',
                  borderRadius: '10px',
                  fontWeight: 'bold',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Eraser size={16} />
                <span>تنظيف الزوائد 🧹</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAutoTranslate}
              disabled={isTranslating}
              style={{
                flex: 1,
                padding: '8px 10px',
                backgroundColor: '#e0f2fe',
                color: '#0284c7',
                border: '1px solid #bae6fd',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '0.85rem',
                cursor: isTranslating ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              {isTranslating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
              <span>{isTranslating ? 'جاري الترجمة...' : 'ترجمة ذكية 🪄'}</span>
            </button>
          </div>

          {/* Suggestion Banner */}
          {hasArtifacts && (
            <div
              onClick={handleClean}
              style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fef3c7',
                borderRadius: '10px',
                padding: '8px 12px',
                marginBottom: '14px',
                cursor: 'pointer',
                fontSize: '0.85rem'
              }}
            >
              <div style={{ color: '#b45309', fontWeight: 'bold', marginBottom: '2px' }}>
                💡 اقتراح إزالة الترقيم والزوائد (اضغط للتطبيق):
              </div>
              <div style={{ color: '#1f2937', fontWeight: '600' }}>
                "{cleanedCandidate}"
              </div>
            </div>
          )}

          {/* Report Button */}
          <div
            onClick={handleReport}
            style={{
              backgroundColor: isReported ? '#ecfdf5' : '#fef2f2',
              border: `1px solid ${isReported ? '#a7f3d0' : '#fecaca'}`,
              borderRadius: '12px',
              padding: '10px 14px',
              marginBottom: '18px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            {isReported ? (
              <>
                <CheckCircle size={18} color="#10b981" />
                <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#047857' }}>
                  تم وسم البطاقة للتنبيه والمراجعة 🚩
                </span>
              </>
            ) : (
              <>
                <Flag size={18} color="#ef4444" />
                <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#b91c1c' }}>
                  تنبيه بوجود خطأ في البطاقة / وسم للمراجعة ⚠️
                </span>
              </>
            )}
          </div>

          {/* Bottom Actions */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: '12px',
                backgroundColor: '#f1f5f9',
                color: '#64748b',
                border: 'none',
                borderRadius: '14px',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                cursor: 'pointer'
              }}
            >
              إلغاء
            </button>
            <button
              onClick={handleConfirmSave}
              style={{
                flex: 1.5,
                padding: '12px',
                backgroundColor: '#16a34a',
                color: 'white',
                border: 'none',
                borderRadius: '14px',
                fontWeight: 'bold',
                fontSize: '1rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 0 #15803d'
              }}
            >
              <Save size={18} />
              <span>حفظ التعديل</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
