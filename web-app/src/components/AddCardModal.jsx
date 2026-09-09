import React, { useState, useRef } from 'react';
import { Plus, Wand2, Loader2, FileSpreadsheet } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const AddCardModal = ({ isOpen, onClose, onSaveBatch, targetTitle }) => {
  const [esText, setEsText] = useState('');
  const [arText, setArText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const isArabic = (s) => /[\u0600-\u06FF]/.test(s);
  const clean = (s) => (s ? s.trim().replace(/^["']|["']$/g, '').trim() : '');

  // Parse lines to check if they contain pairs (e.g. "Hola, مرحباً" or "Hola - مرحباً" or "Hola \t مرحباً")
  const parsePairsFromText = (text) => {
    if (!text || !text.trim()) return [];
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const pairs = [];

    lines.forEach(line => {
      let parts = [];
      if (line.includes('\t')) parts = line.split('\t');
      else if (line.includes(' - ')) parts = line.split(' - ');
      else if (line.includes(' – ')) parts = line.split(' – ');
      else if (line.includes(' — ')) parts = line.split(' — ');
      else if (line.includes(';')) parts = line.split(';');
      else if (line.includes('=')) parts = line.split('=');
      else if (line.includes(',')) {
        const chunks = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' || char === "'") inQuotes = !inQuotes;
          else if (char === ',' && !inQuotes) {
            chunks.push(cur);
            cur = '';
            continue;
          }
          cur += char;
        }
        chunks.push(cur);
        parts = chunks;
      }

      if (parts.length >= 2) {
        const p1 = clean(parts[0]);
        const p2 = clean(parts[1]);
        if (p1 && p2) {
          if (isArabic(p1) && !isArabic(p2)) {
            pairs.push({ es: p2, ar: p1 });
          } else {
            pairs.push({ es: p1, ar: p2 });
          }
        }
      }
    });

    return pairs;
  };

  const detectedPairs = parsePairsFromText(esText);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result || '';
      setEsText(content);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleTranslate = async (text, fromLang, toLang) => {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${fromLang}|${toLang}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.responseData && data.responseData.translatedText) {
          return data.responseData.translatedText;
        }
      }
    } catch (e) {
      console.error('Auto translation error', e);
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let rawEs = esText.trim();
    let rawAr = arText.trim();

    if (!rawEs && !rawAr) {
      alert('يرجى كتابة أو لصق الكلمات أولاً!');
      return;
    }

    setIsTranslating(true);

    try {
      // 1. If paired items were detected in esText (e.g. from copy-pasting CSV/Quizlet lines)
      if (detectedPairs.length > 0) {
        if (onSaveBatch) {
          onSaveBatch(detectedPairs);
        }
        setEsText('');
        setArText('');
        onClose();
        return;
      }

      // 2. Otherwise handle separate lines or single items with auto-translation
      const esLines = rawEs ? rawEs.split(/\r?\n/).map(l => l.trim()).filter(Boolean) : [];
      const arLines = rawAr ? rawAr.split(/\r?\n/).map(l => l.trim()).filter(Boolean) : [];

      const itemsToSave = [];

      if (esLines.length > 1 || arLines.length > 1) {
        const maxCount = Math.max(esLines.length, arLines.length);

        for (let i = 0; i < maxCount; i++) {
          let singleEs = esLines[i] || '';
          let singleAr = arLines[i] || '';

          if (singleEs && !singleAr) {
            try {
              const tr = await handleTranslate(singleEs, 'es', 'ar');
              singleAr = tr || singleEs;
            } catch (err) {
              singleAr = singleEs;
            }
          } else if (singleAr && !singleEs) {
            try {
              const tr = await handleTranslate(singleAr, 'ar', 'es');
              singleEs = tr || singleAr;
            } catch (err) {
              singleEs = singleAr;
            }
          }

          if (singleEs) {
            itemsToSave.push({ es: singleEs, ar: singleAr || singleEs });
          }
        }
      } else {
        // Single item
        let singleEs = rawEs;
        let singleAr = rawAr;

        if (singleEs && !singleAr) {
          try {
            const tr = await handleTranslate(singleEs, 'es', 'ar');
            singleAr = tr || singleEs;
          } catch (err) {
            singleAr = singleEs;
          }
        } else if (singleAr && !singleEs) {
          try {
            const tr = await handleTranslate(singleAr, 'ar', 'es');
            singleEs = tr || singleAr;
          } catch (err) {
            singleEs = singleAr;
          }
        }

        if (singleEs) {
          itemsToSave.push({ es: singleEs, ar: singleAr || singleEs });
        }
      }

      if (itemsToSave.length > 0 && onSaveBatch) {
        onSaveBatch(itemsToSave);
      }

      setEsText('');
      setArText('');
      onClose();
    } catch (err) {
      console.error('Error during card addition', err);
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="deck-modal"
          onClick={e => e.stopPropagation()}
          dir="rtl"
          style={{ maxWidth: '520px', width: '90%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', backgroundColor: '#181830', color: 'white', borderRadius: '24px', border: '2px solid rgba(255,255,255,0.1)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={24} color="#10b981" />
              إضافة بطاقات إلى {targetTitle || 'المجموعة'}
            </h3>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: '1.4rem', cursor: 'pointer' }}>✕</button>
          </div>

          {/* Direct File Upload button inside modal */}
          <div style={{ marginBottom: '16px' }}>
            <input 
              type="file" 
              ref={fileInputRef} 
              accept=".csv, .txt, .tsv" 
              onChange={handleFileUpload} 
              style={{ display: 'none' }} 
            />
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '2px dashed #10b981',
                color: '#10b981',
                borderRadius: '12px',
                padding: '12px',
                fontWeight: 'bold',
                fontSize: '0.95rem',
                cursor: 'pointer'
              }}
            >
              <FileSpreadsheet size={20} />
              رفع ملف CSV أو TXT مباشرة إلى هذه المجموعة 📁
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '0.9rem', color: '#fbbf24', fontWeight: 'bold' }}>
                  الصق الكلمات أو الجمل هنا:
                </label>
                {detectedPairs.length > 0 && (
                  <span style={{ backgroundColor: '#10b981', color: 'white', padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                    تم التعرف على {detectedPairs.length} بطاقة (إسباني + عربي) ✓
                  </span>
                )}
              </div>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                يدعم النسخ واللصق المباشر من Quizlet أو Excel أو CSV (مفصولة بفاصلة ، أو شرطة - أو Tab):
              </p>
              <textarea 
                value={esText}
                onChange={e => setEsText(e.target.value)}
                placeholder={"Hola, مرحباً\nAdiós, وداعاً\nGracias - شكراً\nBuenos días \t صباح الخير"}
                dir="ltr"
                rows={6}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid #4338ca',
                  backgroundColor: '#0f172a',
                  color: 'white',
                  fontSize: '1.05rem',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'monospace',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {detectedPairs.length === 0 && (
              <div>
                <label style={{ display: 'block', fontSize: '0.9rem', color: '#38bdf8', fontWeight: 'bold', marginBottom: '6px' }}>
                  الترجمة العربية (اختياري، في حال قمت بلصق إسباني فقط):
                </label>
                <textarea 
                  value={arText}
                  onChange={e => setArText(e.target.value)}
                  placeholder="اتركها فارغة للترجمة التلقائية 🪄"
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: '1px solid #0284c7',
                    backgroundColor: '#0f172a',
                    color: 'white',
                    fontSize: '1.05rem',
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button 
                type="submit"
                disabled={isTranslating}
                style={{
                  flex: 1,
                  backgroundColor: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '14px',
                  fontWeight: 'bold',
                  fontSize: '1.05rem',
                  cursor: isTranslating ? 'wait' : 'pointer',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {isTranslating ? <Loader2 size={20} className="animate-spin" /> : <Wand2 size={20} />}
                {isTranslating ? 'جاري الحفظ والترجمة...' : `حفظ البطاقات (${detectedPairs.length > 0 ? detectedPairs.length : 'دفعة واحدة'}) ✨`}
              </button>
              <button 
                type="button"
                onClick={onClose}
                style={{
                  backgroundColor: '#475569',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '14px 20px',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  cursor: 'pointer'
                }}
              >
                إلغاء
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
