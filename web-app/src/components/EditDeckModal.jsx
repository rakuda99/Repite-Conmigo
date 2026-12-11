import React, { useState } from 'react';
import { X, Plus, Trash2, Save, ClipboardList } from 'lucide-react';
import { motion } from 'framer-motion';

export const EditDeckModal = ({ deck, onClose, onSave, onDelete }) => {
  const [titleAr, setTitleAr] = useState(deck?.title?.['ar-SA'] || '');
  const [titleEn, setTitleEn] = useState(deck?.title?.['en-US'] || '');
  const [sentences, setSentences] = useState(deck?.sentences || []);
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const handleAddSentence = () => {
    setSentences([...sentences, { ar: '', es: '', translation: '' }]);
  };

  const handleAddBulk = () => {
    if (!bulkText.trim()) return;
    const lines = bulkText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const newItems = [];
    const isArabic = (s) => /[\u0600-\u06FF]/.test(s);
    const clean = (s) => (s ? s.trim().replace(/^["']|["']$/g, '').trim() : '');

    lines.forEach(line => {
      let parts = [];
      if (line.includes('\t')) parts = line.split('\t');
      else if (line.includes(' - ')) parts = line.split(' - ');
      else if (line.includes(' – ')) parts = line.split(' – ');
      else if (line.includes(' — ')) parts = line.split(' — ');
      else if (line.includes(';')) parts = line.split(';');
      else if (line.includes('=')) parts = line.split('=');
      else if (line.includes(',')) parts = line.split(',');

      if (parts.length >= 2) {
        const p1 = clean(parts[0]);
        const p2 = clean(parts[1]);
        if (p1 && p2) {
          if (isArabic(p1) && !isArabic(p2)) {
            newItems.push({ es: p2, ar: p1, translation: p2 });
          } else {
            newItems.push({ es: p1, ar: p2, translation: p1 });
          }
        }
      }
    });

    if (newItems.length > 0) {
      setSentences([...sentences, ...newItems]);
      setBulkText('');
      setShowBulkBox(false);
      alert(`تمت إضافة ${newItems.length} جملة إلى القائمة! تذكر الضغط على "حفظ التعديلات".`);
    } else {
      alert("لم نتمكن من التعرف على الكلمات. تأكد من وضع الكلمة وترجمتها مفصولين بفاصلة (,) أو شرطة (-) أو Tab.");
    }
  };

  const handleUpdateSentence = (index, field, value) => {
    const newSentences = [...sentences];
    newSentences[index][field] = value;
    if (field === 'es') newSentences[index].translation = value;
    setSentences(newSentences);
  };

  const handleDeleteSentence = (index) => {
    setSentences(sentences.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    onSave({
      ...deck,
      title: { ...deck.title, 'ar-SA': titleAr, 'en-US': titleEn },
      sentences: sentences.filter(s => s.ar?.trim() || s.text?.trim() || s.es?.trim() || s.translation?.trim()) // filter empty ones
    });
  };

  if (!deck) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 2000 }}>
      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="deck-modal"
        style={{ maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}
        dir="rtl"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 className="modal-title" style={{ margin: 0 }}>تعديل المجموعة</h2>
            {onDelete && deck?.id !== 'custom_mix_deck' && (
              <button 
                type="button"
                onClick={() => {
                  if (window.confirm("هل أنت متأكد من حذف هذه المجموعة بالكامل؟")) {
                    onDelete(deck.id || deck);
                  }
                }} 
                title="حذف المجموعة بالكامل"
                style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', borderRadius: '8px', padding: '6px 12px', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 'bold' }}
              >
                <Trash2 size={16} /> حذف المجموعة
              </button>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="deck-title-ar" style={{ color: '#4cc0ea', fontWeight: 'bold' }}>اسم المجموعة (عربي)</label>
            <input 
              id="deck-title-ar"
              value={titleAr}
              onChange={e => setTitleAr(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', marginTop: '8px', fontSize: '1.1rem' }}
            />
          </div>
          <div>
            <label htmlFor="deck-title-en" style={{ color: '#4cc0ea', fontWeight: 'bold' }}>اسم المجموعة (إنجليزي / لاتيني)</label>
            <input 
              id="deck-title-en"
              value={titleEn}
              onChange={e => setTitleEn(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', marginTop: '8px', fontSize: '1.1rem', textAlign: 'left' }}
              dir="ltr"
            />
          </div>

          <div style={{ marginTop: '16px' }}>
            <h3 style={{ color: 'white', marginBottom: '16px' }}>الكلمات / الجمل ({sentences.length})</h3>
            {sentences.map((s, idx) => (
              <div key={idx} style={{ backgroundColor: '#1a2f26', padding: '16px', borderRadius: '12px', marginBottom: '12px', position: 'relative' }}>
                <button 
                  onClick={() => handleDeleteSentence(idx)}
                  style={{ position: 'absolute', top: '16px', left: '16px', background: 'none', border: 'none', color: '#ff4b4b', cursor: 'pointer' }}
                >
                  <Trash2 size={20} />
                </button>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '32px' }}>
                  <input 
                    placeholder="النص بالعربية"
                    value={s.ar || s.text || ''}
                    onChange={e => handleUpdateSentence(idx, 'ar', e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: 'none' }}
                  />
                  <input 
                    placeholder="النص بالإسبانية"
                    value={s.es || s.translation || ''}
                    onChange={e => handleUpdateSentence(idx, 'es', e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: 'none', textAlign: 'left' }}
                    dir="ltr"
                  />
                </div>
              </div>
            ))}
            {showBulkBox && (
              <div style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '14px', border: '1px solid #10b981', marginTop: '12px', marginBottom: '12px' }}>
                <label htmlFor="deck-bulk-text" style={{ display: 'block', color: '#10b981', fontWeight: 'bold', marginBottom: '6px' }}>
                  ألصق قائمة الكلمات والجمل هنا (Copy & Paste):
                </label>
                <p style={{ color: '#94a3b8', fontSize: '0.8rem', margin: '0 0 8px 0' }}>
                  مثال: <code dir="ltr">Hola, مرحباً</code> أو <code dir="ltr">Adiós - وداعاً</code> أو من Excel مفصولة بـ Tab
                </p>
                <textarea 
                  id="deck-bulk-text"
                  value={bulkText}
                  onChange={e => setBulkText(e.target.value)}
                  placeholder={"Hola, مرحباً\nAdiós, وداعاً\nGracias, شكراً"}
                  rows={5}
                  dir="ltr"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #334155', backgroundColor: '#1e293b', color: 'white', fontSize: '1rem', boxSizing: 'border-box', fontFamily: 'monospace' }}
                />
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button 
                    type="button"
                    onClick={handleAddBulk}
                    style={{ flex: 1, padding: '10px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    إضافة هذه الجمل للقائمة ✓
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowBulkBox(false)}
                    style={{ padding: '10px 16px', backgroundColor: '#475569', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
              <button 
                type="button"
                onClick={handleAddSentence}
                style={{ padding: '12px', borderRadius: '12px', border: '2px dashed #4cc0ea', background: 'none', color: '#4cc0ea', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
              >
                <Plus size={18} /> إضافة كلمة واحدة
              </button>
              <button 
                type="button"
                onClick={() => setShowBulkBox(!showBulkBox)}
                style={{ padding: '12px', borderRadius: '12px', border: '2px dashed #10b981', background: 'none', color: '#10b981', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
              >
                <ClipboardList size={18} /> لصق جمل دفعة واحدة 📋
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button 
            onClick={handleSave}
            style={{ flex: 2, padding: '16px', borderRadius: '12px', border: 'none', backgroundColor: '#58cc02', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
          >
            <Save size={24} /> حفظ التعديلات
          </button>
          {onDelete && deck?.id !== 'custom_mix_deck' && (
            <button 
              type="button"
              onClick={() => {
                if (window.confirm("هل أنت متأكد من حذف هذه المجموعة؟")) {
                  onDelete(deck.id || deck);
                }
              }}
              style={{ flex: 1, padding: '16px', borderRadius: '12px', border: 'none', backgroundColor: '#ff4b4b', color: 'white', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer' }}
            >
              حذف المجموعة
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};




