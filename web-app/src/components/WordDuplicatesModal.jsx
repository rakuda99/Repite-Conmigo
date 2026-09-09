import React, { useState, useMemo } from 'react';
import { X, Search, Trash2, Sparkles, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import libraryData from '../library.json';
import { isWord } from '../logic/wordClassifier';
import { recordDeletedCard } from '../logic/storage';

export const WordDuplicatesModal = ({ isOpen, onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [scanVersion, setScanVersion] = useState(0);

  // Scan all sources for duplicate words
  const { duplicateGroups, totalDuplicatesCount, totalOccurrencesCount } = useMemo(() => {
    // 1. Load Custom Decks
    let customDecks = [];
    try {
      const saved = localStorage.getItem('repite_custom_decks');
      if (saved) customDecks = JSON.parse(saved);
    } catch (e) {}

    // 2. Load Custom Daily Sentences
    let customDaily = [];
    try {
      const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
      if (savedDaily) customDaily = JSON.parse(savedDaily);
    } catch (e) {}

    // 3. Load Removed list
    let removedList = new Set();
    try {
      const savedRemoved = localStorage.getItem('repite_removed_daily_sentences');
      if (savedRemoved) {
        const parsed = JSON.parse(savedRemoved);
        removedList = new Set(parsed.map(k => (k || '').trim().toLowerCase()));
      }
    } catch (e) {}

    // Word Map: normalized word -> array of occurrences
    const wordMap = new Map();

    const addOccurrence = (wordEs, wordAr, source, deckId, deckTitle, itemIndex) => {
      const cleanEs = (wordEs || '').trim().toLowerCase();
      if (!cleanEs) return;
      if (removedList.has(cleanEs)) return;

      const key = `${source}_${deckId}_${itemIndex}_${cleanEs}`;
      const item = {
        key,
        source,
        deckId,
        deckTitle: deckTitle || 'مجموعة بدون اسم',
        itemIndex,
        es: (wordEs || '').trim(),
        ar: (wordAr || '').trim() || 'بدون ترجمة',
        cleanEs
      };

      if (!wordMap.has(cleanEs)) {
        wordMap.set(cleanEs, []);
      }
      wordMap.get(cleanEs).push(item);
    };

    // Index custom decks
    customDecks.forEach(deck => {
      const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || (typeof deck.title === 'string' ? deck.title : '') || deck.id;
      (deck.sentences || []).forEach((s, idx) => {
        const es = s.es || s.translation || s.text || '';
        const ar = s.ar || (s.text && s.text !== s.es ? s.text : '') || s.translation || '';
        addOccurrence(es, ar, 'custom_deck', deck.id, title, idx);
      });
    });

    // Index custom daily sentences
    customDaily.forEach((s, idx) => {
      const es = s.es || s.translation || s.text || '';
      const ar = s.ar || '';
      addOccurrence(es, ar, 'daily', 'daily_custom', 'الجمل والكلمات اليومية المضافة', idx);
    });

    // Index built-in library words
    libraryData.forEach(deck => {
      const title = deck.title?.['ar-SA'] || deck.title?.['en-US'] || '';
      (deck.sentences || []).forEach((s, idx) => {
        if (isWord(s, title)) {
          const es = s.es || s.translation || s.text || '';
          const ar = s.ar || s.translation || '';
          addOccurrence(es, ar, 'library', deck.id, title, idx);
        }
      });
    });

    // Filter only duplicates (groups with >= 2 occurrences)
    const groups = [];
    let dupCount = 0;
    let occCount = 0;

    wordMap.forEach((occurrences, cleanEs) => {
      if (occurrences.length > 1) {
        dupCount++;
        occCount += occurrences.length;
        groups.push({
          cleanEs,
          wordDisplay: occurrences[0].es,
          meaningDisplay: occurrences.find(o => o.ar && o.ar !== 'بدون ترجمة')?.ar || occurrences[0].ar,
          occurrences
        });
      }
    });

    // Sort by number of occurrences descending
    groups.sort((a, b) => b.occurrences.length - a.occurrences.length);

    return {
      duplicateGroups: groups,
      totalDuplicatesCount: dupCount,
      totalOccurrencesCount: occCount
    };
  }, [scanVersion]);

  // Filter groups by search query
  const filteredGroups = useMemo(() => {
    if (!searchTerm.trim()) return duplicateGroups;
    const query = searchTerm.trim().toLowerCase();
    return duplicateGroups.filter(g => 
      g.cleanEs.includes(query) || 
      g.meaningDisplay.toLowerCase().includes(query) ||
      g.occurrences.some(o => o.deckTitle.toLowerCase().includes(query))
    );
  }, [duplicateGroups, searchTerm]);

  // Toggle selection for a single occurrence key
  const handleToggleKey = (key) => {
    const next = new Set(selectedKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelectedKeys(next);
  };

  // Smart select: Select all duplicates EXCEPT the first original in each group
  const handleSmartSelectDuplicates = () => {
    const next = new Set();
    filteredGroups.forEach(group => {
      // Keep the first occurrence (index 0), select the rest for deletion
      group.occurrences.slice(1).forEach(occ => {
        next.add(occ.key);
      });
    });
    setSelectedKeys(next);
  };

  // Select all visible occurrences
  const handleSelectAll = () => {
    const next = new Set(selectedKeys);
    filteredGroups.forEach(group => {
      group.occurrences.forEach(occ => next.add(occ.key));
    });
    setSelectedKeys(next);
  };

  // Deselect all
  const handleDeselectAll = () => {
    setSelectedKeys(new Set());
  };

  // Execute Deletion of selected keys
  const handleDeleteSelected = () => {
    if (selectedKeys.size === 0) {
      alert('يرجى تحديد الكلمات المراد حذفها أولاً.');
      return;
    }

    const confirmMsg = `هل أنت متأكد من حذف ${selectedKeys.size} نسخة كلمة مكررة من المجموعات المحددة؟`;
    if (!window.confirm(confirmMsg)) {
      return;
    }

    try {
      // 1. Delete from repite_custom_decks
      let customDecks = [];
      const saved = localStorage.getItem('repite_custom_decks');
      if (saved) customDecks = JSON.parse(saved);

      customDecks = customDecks.map(deck => {
        const newSentences = (deck.sentences || []).filter((s, idx) => {
          const es = s.es || s.translation || s.text || '';
          const cleanEs = (es || '').trim().toLowerCase();
          const key = `custom_deck_${deck.id}_${idx}_${cleanEs}`;
          return !selectedKeys.has(key);
        });
        return { ...deck, sentences: newSentences };
      });
      localStorage.setItem('repite_custom_decks', JSON.stringify(customDecks));

      // 2. Delete from repite_custom_daily_sentences
      let customDaily = [];
      const savedDaily = localStorage.getItem('repite_custom_daily_sentences');
      if (savedDaily) customDaily = JSON.parse(savedDaily);

      customDaily = customDaily.filter((s, idx) => {
        const es = s.es || s.translation || s.text || '';
        const cleanEs = (es || '').trim().toLowerCase();
        const key = `daily_daily_custom_${idx}_${cleanEs}`;
        return !selectedKeys.has(key);
      });
      localStorage.setItem('repite_custom_daily_sentences', JSON.stringify(customDaily));

      // 3. For library words that were selected: permanently register them in repite_deleted_cards & repite_removed_daily_sentences
      let removedList = [];
      const savedRemoved = localStorage.getItem('repite_removed_daily_sentences');
      if (savedRemoved) removedList = JSON.parse(savedRemoved);

      let libraryRemovedCount = 0;
      duplicateGroups.forEach(group => {
        group.occurrences.forEach(occ => {
          if (occ.source === 'library' && selectedKeys.has(occ.key)) {
            recordDeletedCard(occ.deckId, { es: occ.cleanEs });
            if (!removedList.includes(occ.cleanEs)) {
              removedList.push(occ.cleanEs);
              libraryRemovedCount++;
            }
          }
        });
      });
      if (libraryRemovedCount > 0) {
        localStorage.setItem('repite_removed_daily_sentences', JSON.stringify(removedList));
      }

      // 4. Notify app
      window.dispatchEvent(new Event('repite_decks_updated'));

      alert(`تم بنجاح إزالة ${selectedKeys.size} كلمة مكررة من مجموعاتك! ✨`);

      // Reset selection and re-scan
      setSelectedKeys(new Set());
      setScanVersion(v => v + 1);
    } catch (err) {
      console.error('Error deleting duplicate words:', err);
      alert('حدث خطأ أثناء الحذف: ' + err.message);
    }
  };

  if (!isOpen) return null;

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
          backgroundColor: 'rgba(0, 0, 0, 0.75)', 
          zIndex: 9999, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          padding: '16px' 
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: '#131f24',
            color: 'white',
            borderRadius: '24px',
            border: '2px solid #2a3f4a',
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            direction: 'rtl',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
          }}
        >
          {/* Header */}
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #2a3f4a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ padding: '10px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                <Search size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 'bold' }}>فحص وصيانة الكلمات المكررة</h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#9ca3af', marginTop: '4px' }}>
                  ابحث عن الكلمات المكررة في المجموعات وحدد ما تريد حذفه للحفاظ على نظافة الذاكرة
                </p>
              </div>
            </div>
            <button 
              onClick={onClose} 
              style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '6px' }}
            >
              <X size={24} />
            </button>
          </div>

          {/* Stats Bar */}
          <div style={{ padding: '12px 24px', backgroundColor: 'rgba(0,0,0,0.2)', borderBottom: '1px solid #2a3f4a', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
              <Sparkles size={18} color="#f59e0b" />
              <span>تم العثور على: <strong>{totalDuplicatesCount}</strong> كلمة مكررة ({totalOccurrencesCount} موضعاً)</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={handleSmartSelectDuplicates}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}
                title="تحديد النسخ المكررة مع إبقاء النسخة الأصلية الأولى من كل كلمة"
              >
                تحديد المكرر تلقائياً ✨
              </button>
              <button 
                onClick={selectedKeys.size === totalOccurrencesCount ? handleDeselectAll : handleSelectAll}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #374151', backgroundColor: '#1f2937', color: '#e5e7eb', cursor: 'pointer', fontSize: '0.85rem' }}
              >
                {selectedKeys.size > 0 ? 'إلغاء التحديد' : 'تحديد الكل'}
              </button>
            </div>
          </div>

          {/* Search Filter */}
          <div style={{ padding: '12px 24px', borderBottom: '1px solid #2a3f4a' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'rgba(0,0,0,0.3)', border: '1px solid #2a3f4a', borderRadius: '12px', padding: '8px 14px' }}>
              <Search size={18} color="#9ca3af" />
              <input 
                type="text" 
                placeholder="ابحث عن كلمة معينة أو اسم مجموعة..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{ flex: 1, background: 'none', border: 'none', color: 'white', fontSize: '0.95rem', outline: 'none' }}
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Duplicates List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
            {filteredGroups.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                <Check size={48} color="#10b981" style={{ marginBottom: '12px' }} />
                <h4 style={{ color: 'white', margin: 0, fontSize: '1.15rem' }}>لا توجد كلمات مكررة!</h4>
                <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem' }}>
                  {searchTerm ? 'لا توجد نتائج تطابق بحثك.' : 'مجموعات الكلمات نظيفة تماماً ولا تحتوي على تكرار.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {filteredGroups.map(group => {
                  const selectedInGroup = group.occurrences.filter(o => selectedKeys.has(o.key)).length;

                  return (
                    <div 
                      key={group.cleanEs} 
                      style={{ 
                        backgroundColor: '#1a282f', 
                        border: selectedInGroup > 0 ? '2px solid rgba(239, 68, 68, 0.5)' : '1px solid #2a3f4a', 
                        borderRadius: '16px', 
                        padding: '14px 16px',
                        transition: 'border 0.2s'
                      }}
                    >
                      {/* Word Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
                        <div>
                          <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#38bdf8', direction: 'ltr', display: 'inline-block' }}>
                            {group.wordDisplay}
                          </span>
                          <span style={{ margin: '0 8px', color: '#9ca3af' }}>➔</span>
                          <span style={{ fontSize: '1.05rem', color: '#e5e7eb' }}>
                            {group.meaningDisplay}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.8rem', padding: '4px 8px', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', fontWeight: 'bold' }}>
                          مكررة {group.occurrences.length} مرات
                        </span>
                      </div>

                      {/* Occurrences List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {group.occurrences.map((occ, idx) => {
                          const isChecked = selectedKeys.has(occ.key);
                          const isFirstOriginal = idx === 0;

                          return (
                            <div 
                              key={occ.key}
                              onClick={() => handleToggleKey(occ.key)}
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'space-between', 
                                padding: '8px 12px', 
                                borderRadius: '10px', 
                                backgroundColor: isChecked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(0,0,0,0.2)', 
                                border: isChecked ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.05)',
                                cursor: 'pointer'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input 
                                  type="checkbox" 
                                  checked={isChecked}
                                  onChange={() => handleToggleKey(occ.key)}
                                  onClick={e => e.stopPropagation()}
                                  style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#ef4444' }}
                                />
                                <div>
                                  <span style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'white' }}>
                                    {occ.deckTitle}
                                  </span>
                                  {occ.ar && occ.ar !== group.meaningDisplay && (
                                    <span style={{ fontSize: '0.8rem', color: '#9ca3af', marginRight: '8px' }}>
                                      ({occ.ar})
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {isFirstOriginal ? (
                                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                                    النسخة 1 (الأصلية)
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
                                    نسخة مكررة {idx + 1}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div style={{ padding: '16px 24px', borderTop: '1px solid #2a3f4a', backgroundColor: '#101a1e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.95rem', color: '#9ca3af' }}>
              المحدد للحذف: <strong style={{ color: selectedKeys.size > 0 ? '#ef4444' : 'white' }}>{selectedKeys.size}</strong> كلمة
            </span>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={onClose}
                style={{ padding: '10px 18px', borderRadius: '12px', border: '1px solid #374151', backgroundColor: '#1f2937', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}
              >
                إغلاق
              </button>
              <button 
                onClick={handleDeleteSelected}
                disabled={selectedKeys.size === 0}
                style={{ 
                  padding: '10px 24px', 
                  borderRadius: '12px', 
                  border: 'none', 
                  backgroundColor: selectedKeys.size > 0 ? '#ef4444' : '#4b5563', 
                  color: 'white', 
                  cursor: selectedKeys.size > 0 ? 'pointer' : 'not-allowed', 
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: selectedKeys.size > 0 ? '0 4px 12px rgba(239, 68, 68, 0.3)' : 'none'
                }}
              >
                <Trash2 size={18} />
                حذف الكلمات المحددة ({selectedKeys.size})
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
