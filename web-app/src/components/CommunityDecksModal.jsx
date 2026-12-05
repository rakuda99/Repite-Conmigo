import React, { useState, useEffect, useRef } from 'react';
import { Download, X, BookOpen, Loader2, UploadCloud, FileSpreadsheet } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchCommunityDecks, updateDeckInCloud } from '../logic/cloud';

export const CommunityDecksModal = ({ isOpen, onClose, onDownload }) => {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef(null);
  const [activeDeckId, setActiveDeckId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadDecks();
    }
  }, [isOpen]);

  const loadDecks = () => {
    setLoading(true);
    fetchCommunityDecks().then(data => {
      setDecks(data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  };

  const handleExportCSV = (deck) => {
    try {
      const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || 'مجموعة';
      let csvContent = '\uFEFF'; // UTF-8 BOM to ensure Arabic characters display correctly in Excel
      csvContent += 'ID,Group_Name,Source_Text,Translation\n';
      
      const cards = deck.sentences || deck.content || [];
      cards.forEach((card, idx) => {
        const id = card.id !== undefined ? card.id : idx;
        const text = (card.text || card.es || '').replace(/"/g, '""');
        const translation = (card.translation || card.ar || '').replace(/"/g, '""');
        csvContent += `"${id}","${title}","${text}","${translation}"\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Cloud_${title}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export Error:', e);
      alert('حدث خطأ أثناء التصدير.');
    }
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeDeckId) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const lines = text.split('\n');
        
        // Simple CSV parser for standard format
        const updatedCardsMap = new Map();
        
        // Skip header (i = 1)
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          // Split by comma ignoring commas inside quotes
          const regex = /"(.*?)"|([^,]+)/g;
          const parts = [];
          let match;
          while ((match = regex.exec(line)) !== null) {
            parts.push(match[1] !== undefined ? match[1] : match[2]);
          }
          
          if (parts.length >= 4) {
            const id = parts[0].trim();
            const sourceText = parts[2].trim().replace(/""/g, '"');
            const translation = parts[3].trim().replace(/""/g, '"');
            
            if (id && sourceText && translation) {
              updatedCardsMap.set(id, {
                Source_Text: sourceText,
                Translation: translation
              });
            }
          }
        }
        
        if (updatedCardsMap.size === 0) {
          alert('لم يتم العثور على بيانات صالحة في الملف.');
          return;
        }

        const updateCount = await updateDeckInCloud(activeDeckId, updatedCardsMap);
        
        alert(`تم تحديث ${updateCount} سجل بنجاح في قاعدة البيانات السحابية! ✅`);
        loadDecks(); // Reload decks to show changes
      } catch (err) {
        console.error('Import Error:', err);
        alert('حدث خطأ أثناء استيراد الملف وتحديث السحابة.');
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
    setActiveDeckId(null);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="deck-modal"
          onClick={e => e.stopPropagation()}
          style={{ width: '90%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 className="modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={24} color="#1cb0f6" />
              المجموعات السحابية المشتركة
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
              <X size={24} />
            </button>
          </div>
          
          <p style={{ color: '#9ca3af', fontSize: '0.95rem', marginBottom: '24px', lineHeight: '1.6' }}>
            يمكنك تحميل المجموعات لمكتبتك، أو إدارة السجلات بتصديرها كملف Excel (CSV) وتحديث الترجمات (Upsert) للسحابة مباشرة.
          </p>

          <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".csv" onChange={handleImportCSV} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
                <Loader2 size={32} color="#1cb0f6" className="animate-spin" style={{ animation: 'spin 2s linear infinite' }} />
              </div>
            ) : decks.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#9ca3af', padding: '32px 0' }}>
                لا توجد مجموعات متاحة حالياً.
              </div>
            ) : decks.map((deck, idx) => (
              <div key={idx} style={{ 
                backgroundColor: 'rgba(255,255,255,0.05)', 
                border: '2px solid rgba(255,255,255,0.1)', 
                borderRadius: '16px', 
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: 0, color: 'white', fontSize: '1.1rem', marginBottom: '4px' }}>{deck.title?.['ar-SA'] || deck.title || 'بدون عنوان'}</h3>
                    <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>{deck.sentences?.length || 0} بطاقة • {deck.author || 'مستخدم'}</span>
                  </div>
                  <button 
                    onClick={() => {
                      onDownload(deck);
                      alert(`تم تنزيل "${deck.title?.['ar-SA'] || 'المجموعة'}" إلى مجموعاتك بنجاح!`);
                    }}
                    style={{ 
                      backgroundColor: '#1cb0f6', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '12px', 
                      padding: '8px 16px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px', 
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    <Download size={20} />
                    تحميل
                  </button>
                </div>
                
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-start', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
                  <button 
                    onClick={() => handleExportCSV(deck)}
                    style={{ 
                      backgroundColor: 'transparent', 
                      color: '#10b981', 
                      border: '1px solid #10b981', 
                      borderRadius: '8px', 
                      padding: '6px 12px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    <FileSpreadsheet size={16} />
                    تصدير Excel (CSV)
                  </button>
                  <button 
                    onClick={() => {
                      setActiveDeckId(deck.id);
                      fileInputRef.current.click();
                    }}
                    style={{ 
                      backgroundColor: 'transparent', 
                      color: '#f59e0b', 
                      border: '1px solid #f59e0b', 
                      borderRadius: '8px', 
                      padding: '6px 12px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    <UploadCloud size={16} />
                    تحديث السحابة (Upsert)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
