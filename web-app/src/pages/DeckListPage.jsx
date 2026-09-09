import React, { useState, useRef } from 'react';
import { RefreshCw, MessageSquare, Menu, Search, Star, BookOpen } from 'lucide-react';
import { DeckCard } from '../components/DeckCard';
import { DeckOptionsModal } from '../components/DeckOptionsModal';
import { EditDeckModal } from '../components/EditDeckModal';
import { CommunityDecksModal } from '../components/CommunityDecksModal';
import { SmartImportModal } from '../components/SmartImportModal';
import { AddCardModal } from '../components/AddCardModal';
import { LearningPage } from './LearningPage';
import { StoryReadingPage } from './StoryReadingPage';
import { useDecks } from '../logic/useDecks';
import { moveItemToMix, saveBatchCustomDailySentences, saveBatchToCustomDeck, saveBatchToCustomWords } from '../logic/storage';
import { useSync } from '../logic/useSync';
import { AnimatePresence, motion } from 'framer-motion';

export const DeckListPage = ({ pageTitle, decks, onDeckClickOverride, headerAction, filterPredicate, hideCustomDecks, isStoriesPage }) => {
  const [search, setSearch] = useState('');
  const [selectedDeck, setSelectedDeck] = useState(null);
  const [learningDeck, setLearningDeck] = useState(null);
  const [readingStory, setReadingStory] = useState(null);
  const [editingDeck, setEditingDeck] = useState(null);
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [showSmartImportModal, setShowSmartImportModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [addCardTarget, setAddCardTarget] = useState(null);
  const fileInputRef = useRef(null);
  const { user: syncUser, forceSync } = useSync();

  const handleHeaderSync = () => {
    if (!syncUser) {
      alert("يرجى تسجيل الدخول أولاً من صفحة 'إعدادات' ⚙️ في الأسفل لحفظ ومزامنة بطاقاتك ومجموعاتك سحابياً.");
      return;
    }
    forceSync();
    alert("جاري المزامنة السحابية لبياناتك... ☁️");
  };

  const isPassageDeck = (d) => {
    if (!d || !d.sentences || d.sentences.length === 0) return false;
    return d.sentences.some(s => s.contentType === 'passage' || (s.es && s.es.split(/\s+/).length > 25));
  };

  const handleDeckClick = (deck) => {
    if (onDeckClickOverride) {
      onDeckClickOverride(deck);
    } else if (isStoriesPage && isPassageDeck(deck)) {
      setReadingStory(deck);
    } else {
      setSelectedDeck(deck);
    }
  };

  const { allDecks: rawAllDecks, addCustomDeck, updateCustomDeck, deleteCustomDeck, toggleFavorite, isFavorite } = useDecks(decks);

  const allDecks = hideCustomDecks ? decks : rawAllDecks;

  const normalizeText = (str) => {
    if (!str) return '';
    return str
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u065F]/g, '');
  };

  const cleanSearch = normalizeText(search);

  const filteredDecksSearch = allDecks.filter(d => {
    if (!cleanSearch) return true;
    const titleAr = normalizeText(d.title?.['ar-SA'] || (typeof d.title === 'string' ? d.title : ''));
    const titleEn = normalizeText(d.title?.['en-US'] || (typeof d.title === 'string' ? d.title : ''));
    const id = normalizeText(d.id || '');

    if (titleAr.includes(cleanSearch) || titleEn.includes(cleanSearch) || id.includes(cleanSearch)) {
      return true;
    }

    if (d.sentences && Array.isArray(d.sentences)) {
      return d.sentences.some(s => {
        const es = normalizeText(s.es || s.translation || s.text || '');
        const ar = normalizeText(s.ar || s.text || '');
        return es.includes(cleanSearch) || ar.includes(cleanSearch);
      });
    }

    return false;
  });

  const isDaily = (deck) => {
    if (!deck) return false;
    if (deck.isDailyDeck || deck.isMainWordsDeck) return true;
    if (deck.id === 'daily_sentences_main' || deck.id === 'daily_sentences' || deck.id === 'daily' || deck.id === 'custom_words_main') return true;
    const titleAr = deck.title?.['ar-SA'] || (typeof deck.title === 'string' ? deck.title : '');
    const cleanTitle = (titleAr || '').replace(/\s+/g, ' ').trim();
    return cleanTitle === 'الجمل اليوميه' || cleanTitle === 'الجمل اليومية' || cleanTitle === 'مجموعة الكلمات';
  };

  const checkIsFav = (deck) => {
    if (!deck) return false;
    return isFavorite(deck.id, deck.title);
  };

  const displayDecks = filteredDecksSearch.map(deck => {
    if (filterPredicate && deck.sentences) {
      return { ...deck, sentences: deck.sentences.filter(filterPredicate) };
    }
    return deck;
  }).filter(deck => !filterPredicate || (deck.sentences && deck.sentences.length > 0))
    .sort((a, b) => {
      // 1. Daily Deck always #1 at the very top
      const aDaily = isDaily(a);
      const bDaily = isDaily(b);
      if (aDaily && !bDaily) return -1;
      if (!aDaily && bDaily) return 1;
      if (aDaily && bDaily) return 0;

      // 2. Favorite Decks pinned immediately after Daily Deck
      const aFav = checkIsFav(a);
      const bFav = checkIsFav(b);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;

      // 3. Keep original relative order
      return 0;
    });

  const getFilteredDeck = (deck) => {
    if (!deck) return deck;
    if (filterPredicate && deck.sentences) {
      return { ...deck, sentences: deck.sentences.filter(filterPredicate) };
    }
    return deck;
  };


  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isCsvOrTxt = file.name.endsWith('.csv') || file.name.endsWith('.txt') || file.name.endsWith('.tsv');
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;

        if (isCsvOrTxt) {
          const lines = text.split('\n');
          const sentences = [];
          const clean = (val) => (val ? val.trim().replace(/^["']|["']$/g, '').trim() : '');

          lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            let parts = [];
            if (trimmed.includes('\t')) parts = trimmed.split('\t');
            else if (trimmed.includes(' - ')) parts = trimmed.split(' - ');
            else if (trimmed.includes(' – ')) parts = trimmed.split(' – ');
            else if (trimmed.includes(' — ')) parts = trimmed.split(' — ');
            else if (trimmed.includes(';')) parts = trimmed.split(';');
            else if (trimmed.includes(',')) {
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
            } else if (trimmed.includes('=')) parts = trimmed.split('=');

            if (parts.length >= 2) {
              const es = clean(parts[0]);
              const ar = clean(parts[1]);
              if (es && ar) sentences.push({ es, ar });
            }
          });

          if (sentences.length > 0) {
            const baseName = file.name.replace(/\.[^/.]+$/, "");
            addCustomDeck({
              title: { "ar-SA": baseName, "en-US": baseName },
              sentences: sentences
            });
            alert(`تم استيراد ${sentences.length} بطاقة بنجاح من ملف CSV! 🎉`);
            return;
          }
        }

        const data = JSON.parse(text);
        if (data && data.title && data.sentences) {
          addCustomDeck(data);
          alert("تم استيراد المجموعة بنجاح!");
        } else if (Array.isArray(data)) {
          data.forEach(d => {
            if (d.title && d.sentences) addCustomDeck(d);
          });
          alert("تم استيراد المجموعات بنجاح!");
        } else {
          alert("ملف غير صالح.");
        }
      } catch (err) {
        alert("خطأ في قراءة الملف.");
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleExport = (deck) => {
    try {
      const jsonString = JSON.stringify(deck, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${deck.title['en-US'] || deck.title['ar-SA'] || 'deck'}_repite.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("خطأ في تصدير الملف.");
    }
  };

  const handleCreate = () => {
    setNewDeckTitle('');
    setShowCreateModal(true);
  };

  const handleConfirmCreate = () => {
    const trimmed = newDeckTitle.trim();
    if (!trimmed) {
      alert("الرجاء إدخال اسم المجموعة الجديدة.");
      return;
    }
    addCustomDeck({
      title: { "ar-SA": trimmed, "en-US": trimmed },
      sentences: []
    });
    setShowCreateModal(false);
    setNewDeckTitle('');
  };

  if (readingStory) {
    return (
      <div style={{ paddingBottom: '100px' }}>
        <StoryReadingPage 
          story={readingStory} 
          onBack={() => setReadingStory(null)} 
          onDeleteDeck={(storyOrDeck) => {
            deleteCustomDeck(storyOrDeck);
            setReadingStory(null);
          }}
        />
      </div>
    );
  }

  if (learningDeck) {
    return (
      <div style={{ paddingBottom: '100px' }}>
        <LearningPage 
          deck={learningDeck} 
          onBack={() => setLearningDeck(null)} 
        />
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '100px' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', backgroundColor: '#131f24', color: 'white', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Menu size={24} />
          <RefreshCw 
            size={24} 
            color="#32b5e3" 
            style={{ cursor: 'pointer' }}
            title="مزامنة سحابية سريعة ☁️"
            onClick={handleHeaderSync}
          />
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <MessageSquare size={24} />
          <h2 style={{ margin: 0, fontSize: '1.25rem', paddingLeft: '8px' }}>{pageTitle}</h2>
        </div>
      </div>

      {/* Top Actions */}
      <div className="container">
        {headerAction && (
          <div className="top-actions" dir="rtl" style={{ marginBottom: '16px' }}>
            {headerAction}
          </div>
        )}
        
        {!isStoriesPage && (
          <div className="top-actions" dir="rtl">
            <button 
              className="action-btn action-smart-review"
              onClick={() => {
                let reviewSentences = [];
                allDecks.forEach(d => {
                  if (isFavorite(d.id) || String(d.id).startsWith('custom_')) {
                    if (d.sentences) reviewSentences.push(...d.sentences);
                  }
                });
                if (filterPredicate) {
                  reviewSentences = reviewSentences.filter(filterPredicate);
                }
                if (reviewSentences.length === 0) {
                  alert("لا توجد بطاقات مفضلة أو مخصصة للمراجعة في هذا القسم.");
                  return;
                }
                setLearningDeck({
                  title: { 'ar-SA': 'مراجعة ذكية', 'en-US': 'Smart Review' },
                  sentences: reviewSentences.sort(() => Math.random() - 0.5).slice(0, 20)
                });
              }}
            >
              مراجعة ذكية
            </button>
          </div>
        )}

        {!isStoriesPage && !selectedDeck && !learningDeck && !editingDeck && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <button 
            className="action-btn action-selected"
            style={{ width: '100%' }}
            onClick={() => {
              const savedWordsDeck = allDecks.find(d => d.id === 'custom_saved_words' || d.title?.['ar-SA'] === 'الكلمات المختارة' || d.title === 'الكلمات المختارة');
              if (!savedWordsDeck || !savedWordsDeck.sentences || savedWordsDeck.sentences.length === 0) {
                alert('لا يوجد كلمات مختارة حتى الآن. قم بالضغط مرتين (Double Click) على الكلمات في القصص لحفظها هنا.');
                return;
              }
              setLearningDeck(savedWordsDeck);
            }}
          >
            <BookOpen size={24} />
            <span>الكلمات المختارة</span>
          </button>
          
          <button 
            className="action-btn"
            style={{ 
              width: '100%', 
              backgroundColor: 'rgba(28, 176, 246, 0.1)', 
              color: '#1cb0f6',
              border: '2px solid rgba(28, 176, 246, 0.2)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              transition: 'all 0.2s ease'
            }}
            onClick={() => {
              const savedSentencesDeck = allDecks.find(d => d.id === 'custom_saved_sentences');
              if (!savedSentencesDeck || !savedSentencesDeck.sentences || savedSentencesDeck.sentences.length === 0) {
                alert('لا يوجد جمل مختارة حتى الآن. قم بتحديد أي جملة بالماوس في صفحة القصص لحفظها هنا.');
                return;
              }
              setLearningDeck(savedSentencesDeck);
            }}
          >
            <BookOpen size={24} />
            <span>الجمل المختارة</span>
          </button>
        </div>
      )}
        
        <div className="top-actions">
          <div className="search-bar" style={{ width: '100%', marginBottom: 0 }}>
            <Search size={20} color="#38bdf8" />
            <input 
              type="text" 
              placeholder="بحث عن مجموعة، كلمة، أو جملة..." 
              className="search-input"
              value={search}
              onChange={e => setSearch(e.target.value)}
              dir="auto"
            />
            {search && (
              <button 
                onClick={() => setSearch('')}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }}
                title="مسح البحث"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div style={{ marginTop: '24px' }} dir="rtl">
          {displayDecks.map((deck, idx) => (
            <div key={deck.id || idx} style={{ position: 'relative' }}>
              {checkIsFav(deck) && (
                <div style={{ position: 'absolute', top: '-10px', right: '-10px', zIndex: 5, backgroundColor: '#f59e0b', borderRadius: '50%', padding: '4px' }}>
                  <Star size={16} color="white" fill="white" />
                </div>
              )}
              <DeckCard 
                title={deck.title['ar-SA'] || 'Unnamed Deck'}
                totalCards={deck.sentences?.length || 0}
                newCount={deck.sentences?.length || 0}
                hardCount={0}
                reviewCount={0}
                isDailyDeck={isDaily(deck)}
                onAddClick={() => {
                  setAddCardTarget(deck);
                  setShowAddCardModal(true);
                }}
                onClick={() => handleDeckClick(deck)}
              />
            </div>
          ))}
        </div>

        {!isStoriesPage && (
          <div className="bottom-floating-actions" dir="rtl" style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '12px' }}>
            <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".json, .csv, .txt, .tsv" onChange={handleImport} />
            <button className="bottom-btn" onClick={() => setShowSmartImportModal(true)} style={{ whiteSpace: 'nowrap', backgroundColor: '#4f46e5', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 16px', fontWeight: 'bold' }}>☁️ رفع ملف للسحابة (للهاتف)</button>
            <button className="bottom-btn btn-import" onClick={() => setShowSmartImportModal(true)} style={{ whiteSpace: 'nowrap', backgroundColor: '#58cc02', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 16px', fontWeight: 'bold' }}>استيراد ذكي (CSV / Quizlet)</button>
            <button className="bottom-btn btn-import" onClick={() => fileInputRef.current.click()} style={{ whiteSpace: 'nowrap' }}>استيراد ملف</button>
            <button className="bottom-btn btn-create" onClick={handleCreate} style={{ whiteSpace: 'nowrap' }}>إنشاء مجموعة</button>
            <button className="bottom-btn btn-browse" onClick={() => setShowCommunityModal(true)} style={{ whiteSpace: 'nowrap' }}>تصفح المشترك</button>
          </div>
        )}
      </div>

      <DeckOptionsModal 
        isOpen={!!selectedDeck}
        onClose={() => setSelectedDeck(null)}
        deckTitle={selectedDeck?.title ? selectedDeck.title['ar-SA'] : ''}
        isFav={selectedDeck ? checkIsFav(selectedDeck) : false}
        onToggleFavorite={() => {
          if (selectedDeck) toggleFavorite(selectedDeck.id, selectedDeck.title);
        }}
        onAddCards={() => {
          const target = allDecks.find(d => d.id === selectedDeck.id) || selectedDeck;
          setAddCardTarget(target);
          setShowAddCardModal(true);
          setSelectedDeck(null);
        }}
        onEditDeck={() => {
          const originalDeck = allDecks.find(d => d.id === selectedDeck.id) || selectedDeck;
          setEditingDeck(originalDeck);
          setSelectedDeck(null);
        }}
        onStudyFull={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          if (isStoriesPage && isPassageDeck(studyDeck)) {
            setReadingStory(studyDeck);
          } else {
            setLearningDeck(studyDeck);
          }
          setSelectedDeck(null);
        }}
        onStudyHard={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          const sentences = studyDeck?.sentences || [];
          const hardSentences = sentences.slice(0, Math.max(1, Math.floor(sentences.length / 2)));
          setLearningDeck({ ...studyDeck, sentences: hardSentences });
          setSelectedDeck(null);
        }}
        onRandomTest={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          const shuffledDeck = { ...studyDeck, sentences: [...(studyDeck?.sentences || [])].sort(() => Math.random() - 0.5) };
          setLearningDeck(shuffledDeck);
          setSelectedDeck(null);
        }}
        onExportDeck={() => {
          if (selectedDeck) {
            handleExport(selectedDeck);
            setSelectedDeck(null);
          }
        }}
        onPublishDeck={async () => {
          if (selectedDeck) {
            try {
              const { uploadDeckToCloud } = await import('../logic/cloud');
              const deckName = selectedDeck.title?.['ar-SA'] || selectedDeck.title?.['en-US'] || 'المجموعة';
              await uploadDeckToCloud(selectedDeck);
              alert(`تم رفع مجموعة «${deckName}» إلى السحابة بنجاح! ☁️🎉\n\nافتح هاتفك الآن وستجدها فوراً في «المكتبة السحابية 🌍» جاهزة للتنزيل أو التأشير.`);
              setSelectedDeck(null);
            } catch (err) {
              console.error(err);
              alert('حدث خطأ أثناء الرفع إلى السحابة: ' + err.message);
            }
          }
        }}
        onMoveAllToMix={() => {
          if (selectedDeck && selectedDeck.sentences) {
            if (window.confirm(`هل تريد نقل جميع بطاقات (${selectedDeck.title['ar-SA'] || 'المجموعة'}) إلى مجموعة mix وحذف المكرر؟`)) {
              selectedDeck.sentences.forEach(s => {
                moveItemToMix(selectedDeck.id, s);
              });
              alert('تم نقل جميع بطاقات هذه المجموعة إلى مجموعة mix وإزالة المكرر بنجاح! 🔀');
              setSelectedDeck(null);
            }
          }
        }}
        onDeleteDeck={() => {
          if (selectedDeck) {
            const title = selectedDeck.title?.['ar-SA'] || selectedDeck.title?.['en-US'] || 'هذه المجموعة';
            if (window.confirm(`هل أنت متأكد من حذف مجموعة «${title}» نهائياً بجميع بطاقاتها؟`)) {
              deleteCustomDeck(selectedDeck);
              setSelectedDeck(null);
            }
          }
        }}
      />

      <CommunityDecksModal 
        isOpen={showCommunityModal}
        onClose={() => setShowCommunityModal(false)}
        onDownload={(deck) => {
          addCustomDeck(deck);
        }}
      />

      <SmartImportModal 
        isOpen={showSmartImportModal}
        onClose={() => setShowSmartImportModal(false)}
        onImport={(newDeck) => {
          addCustomDeck(newDeck);
          setShowSmartImportModal(false);
        }}
      />

      <AnimatePresence>
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)} style={{ zIndex: 9999 }}>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="deck-modal"
              onClick={e => e.stopPropagation()}
              style={{ width: '90%', maxWidth: '420px', padding: '24px', borderRadius: '24px', backgroundColor: '#131f24', border: '2px solid #2a3f4a' }}
              dir="rtl"
            >
              <h3 style={{ color: 'white', marginTop: 0, marginBottom: '12px', fontSize: '1.25rem' }}>إنشاء مجموعة جديدة ✨</h3>
              <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '16px', marginTop: 0 }}>
                أدخل اسم المجموعة للبدء في إنشائها وإضافة البطاقات:
              </p>
              <input 
                type="text"
                value={newDeckTitle}
                onChange={e => setNewDeckTitle(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleConfirmCreate(); }}
                placeholder="مثال: أهم الكلمات اليومية..."
                autoFocus
                style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '2px solid #2a3f4a', backgroundColor: 'rgba(0,0,0,0.3)', color: 'white', fontSize: '1.05rem', marginBottom: '20px', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  style={{ padding: '10px 18px', borderRadius: '12px', border: 'none', backgroundColor: '#374151', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  إلغاء
                </button>
                <button 
                  onClick={handleConfirmCreate}
                  style={{ padding: '10px 24px', borderRadius: '12px', border: 'none', backgroundColor: '#58cc02', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  إنشاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editingDeck && (
          <EditDeckModal 
            deck={editingDeck}
            onClose={() => setEditingDeck(null)}
            onSave={(updatedDeck) => {
              if (updatedDeck.id && String(updatedDeck.id).startsWith('custom_')) {
                updateCustomDeck(updatedDeck);
              } else {
                // If editing a built-in deck, we save it as a new custom deck
                addCustomDeck(updatedDeck);
              }
              setEditingDeck(null);
            }}
            onDelete={(id) => {
              deleteCustomDeck(id);
              setEditingDeck(null);
            }}
          />
        )}
      </AnimatePresence>

      <AddCardModal 
        isOpen={showAddCardModal}
        onClose={() => setShowAddCardModal(false)}
        targetTitle={addCardTarget?.title?.['ar-SA'] || 'الجمل اليوميه'}
        onSaveBatch={(itemsArray) => {
          if (addCardTarget?.id === 'custom_words_main' || addCardTarget?.isMainWordsDeck || addCardTarget?.title?.['ar-SA'] === 'مجموعة الكلمات') {
            saveBatchToCustomWords(itemsArray);
          } else if (addCardTarget?.isDailyDeck || addCardTarget?.id === 'daily_sentences_main' || addCardTarget?.title?.['ar-SA'] === 'الجمل اليوميه') {
            saveBatchCustomDailySentences(itemsArray);
          } else if (addCardTarget?.id) {
            saveBatchToCustomDeck(addCardTarget.id, addCardTarget.title?.['ar-SA'], itemsArray);
          } else {
            saveBatchCustomDailySentences(itemsArray);
          }
          alert(`تمت إضافة وتخزين ${itemsArray.length} بطاقة بنجاح إلى ` + (addCardTarget?.title?.['ar-SA'] || 'المجموعة') + '! ✨');
        }}
      />
    </div>
  );
};
