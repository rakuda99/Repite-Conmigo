import React, { useState, useRef } from 'react';
import { X, Wand2, FileSpreadsheet, Cloud } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const SmartImportModal = ({ isOpen, onClose, onImport }) => {
  const [title, setTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [uploadToCloud, setUploadToCloud] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const parseLines = (text) => {
    const lines = text.split('\n');
    const sentences = [];

    const clean = (val) => (val ? val.trim().replace(/^["']|["']$/g, '').trim() : '');

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      let parts = [];
      if (trimmed.includes('\t')) {
        parts = trimmed.split('\t');
      } else if (trimmed.includes(' - ')) {
        parts = trimmed.split(' - ');
      } else if (trimmed.includes(' – ')) {
        parts = trimmed.split(' – ');
      } else if (trimmed.includes(' — ')) {
        parts = trimmed.split(' — ');
      } else if (trimmed.includes(';')) {
        parts = trimmed.split(';');
      } else if (trimmed.includes('=')) {
        parts = trimmed.split('=');
      } else if (trimmed.includes(',')) {
        // Handle CSV quoted values like "Hola, amigo", "مرحباً"
        const chunks = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < trimmed.length; i++) {
          const char = trimmed[i];
          if (char === '"' || char === "'") {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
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
        const es = clean(parts[0]);
        const ar = clean(parts[1]);
        if (es && ar) {
          sentences.push({ es, ar });
        }
      }
    });

    return sentences;
  };

  const detectedSentences = parseLines(pastedText);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!title.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      setTitle(baseName);
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPastedText(event.target?.result || '');
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleSmartImport = async () => {
    if (!title.trim() || !pastedText.trim()) {
      alert("الرجاء إدخال اسم المجموعة والنص المراد استيراده.");
      return;
    }

    const sentences = detectedSentences;

    if (sentences.length === 0) {
      alert("لم نتمكن من التعرف على الكلمات. يرجى التأكد من فصل الكلمة عن ترجمتها بفاصلة (,) أو ( - ) أو (مسافة جدولة Tab) أو فاصلة منقوطة (;).");
      return;
    }

    const newDeck = {
      title: { "ar-SA": title.trim(), "en-US": title.trim() },
      sentences: sentences
    };

    onImport(newDeck);

    if (uploadToCloud) {
      setIsUploading(true);
      try {
        const { uploadDeckToCloud } = await import('../logic/cloud');
        await uploadDeckToCloud(newDeck);
        alert(`تم استيراد ${sentences.length} بطاقة ورفعها إلى السحابة بنجاح! ☁️🎉\n\nستظهر الآن فوراً في هاتفك داخل «المكتبة السحابية 🌍» ويمكنك تنزيلها أو التأشير عليها.`);
      } catch (err) {
        console.error("Cloud upload error:", err);
        alert(`تم استيراد المجموعة محلياً، ولكن حدث خطأ أثناء الرفع للسحابة: ${err.message}`);
      } finally {
        setIsUploading(false);
      }
    } else {
      alert(`تم استيراد ${sentences.length} بطاقة بنجاح في الكمبيوتر! 🎉`);
    }

    setTitle('');
    setPastedText('');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="deck-modal"
          onClick={e => e.stopPropagation()}
          style={{ width: '90%', maxWidth: '600px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
          dir="rtl"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 className="modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wand2 size={24} color="#1cb0f6" />
              المستورد الذكي (CSV / Quizlet / Anki)
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
              <X size={24} />
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', paddingRight: '4px' }}>
            <div>
              <label style={{ color: '#9ca3af', display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>اسم المجموعة الجديدة:</label>
              <input 
                type="text" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: كلمات إسبانية هامة، أفعال السفر، إلخ"
                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #2a3f4a', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '1.1rem', boxSizing: 'border-box' }}
              />
            </div>

            {/* Direct CSV/TXT File Upload Button */}
            <div>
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
                  gap: '10px',
                  backgroundColor: 'rgba(88, 204, 2, 0.12)',
                  border: '2px dashed #58cc02',
                  color: '#58cc02',
                  borderRadius: '12px',
                  padding: '14px',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <FileSpreadsheet size={22} />
                <span>رفع ملف CSV أو TXT مباشرة من جهازك 📁</span>
              </button>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ color: '#9ca3af', fontWeight: 'bold' }}>أو الصق محتوى CSV / الكلمات هنا:</label>
                {detectedSentences.length > 0 && (
                  <span style={{ backgroundColor: '#58cc02', color: 'white', padding: '2px 10px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                    تم التعرف على {detectedSentences.length} بطاقة ✓
                  </span>
                )}
              </div>
              <p style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: 0, marginBottom: '8px' }}>
                يدعم ملفات CSV المفصولة بفاصلة (,) أو نقطتين أو شرطة ( - ) أو مسافة Tab أو (;)
              </p>
              <textarea 
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={"Hola, مرحباً\nAdiós, وداعاً\nGracias, شكراً\nPor favor, من فضلك"}
                rows={8}
                dir="ltr"
                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #2a3f4a', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white', fontSize: '1.05rem', resize: 'vertical', fontFamily: 'monospace', boxSizing: 'border-box' }}
              />
            </div>

            {/* Direct Cloud Upload Toggle */}
            <div 
              onClick={() => setUploadToCloud(!uploadToCloud)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                backgroundColor: uploadToCloud ? 'rgba(79, 70, 229, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: uploadToCloud ? '2px solid #4f46e5' : '1px solid #374151',
                borderRadius: '12px',
                padding: '12px',
                cursor: 'pointer',
                userSelect: 'none'
              }}
            >
              <input 
                type="checkbox" 
                checked={uploadToCloud} 
                onChange={(e) => setUploadToCloud(e.target.checked)}
                style={{ width: '22px', height: '22px', accentColor: '#4f46e5', cursor: 'pointer' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', color: uploadToCloud ? '#818cf8' : '#e5e7eb', fontSize: '1rem' }}>
                  ☁️ رفع مباشر إلى السحابة (ليصل لهاتفك فوراً) 📲
                </div>
                <div style={{ fontSize: '0.82rem', color: '#9ca3af', marginTop: '2px' }}>
                  يرسل هذا الملف مباشرة إلى «المكتبة السحابية 🌍» لتتمكن من تنزيله في هاتفك بضغطة زر أو بالتأشير عليه.
                </div>
              </div>
            </div>

            <button 
              onClick={handleSmartImport}
              disabled={isUploading}
              style={{ 
                background: uploadToCloud 
                  ? 'linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)' 
                  : '#1cb0f6', 
                color: 'white', 
                border: 'none', 
                borderRadius: '16px', 
                padding: '16px', 
                fontSize: '1.15rem', 
                fontWeight: 'bold', 
                cursor: isUploading ? 'not-allowed' : 'pointer', 
                boxShadow: '0 4px 0 rgba(0,0,0,0.3)', 
                marginTop: '4px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                opacity: isUploading ? 0.7 : 1
              }}
            >
              {isUploading ? (
                <span>جاري الرفع إلى السحابة... ⏳</span>
              ) : (
                <>
                  <Cloud size={24} />
                  <span>{uploadToCloud ? `استيراد ورفع إلى السحابة للهاتف (${detectedSentences.length} بطاقة) ☁️📲` : `استيراد إلى الكمبيوتر فقط (${detectedSentences.length} بطاقة)`}</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
