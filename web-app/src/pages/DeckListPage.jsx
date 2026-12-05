import React, { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Search, Star, Plus, RefreshCw, Upload, FolderPlus, Globe, Sparkles, Play } from 'lucide-react';

import { DeckCard } from '../components/DeckCard';
import { DeckOptionsModal } from '../components/DeckOptionsModal';
import { EditDeckModal } from '../components/EditDeckModal';
import { CommunityDecksModal } from '../components/CommunityDecksModal';
import { SmartImportModal } from '../components/SmartImportModal';
import { AddCardModal } from '../components/AddCardModal';
const LearningPage = lazy(() => import('./LearningPage').then((m) => ({ default: m.LearningPage })));
const StoryReadingPage = lazy(() => import('./StoryReadingPage').then((m) => ({ default: m.StoryReadingPage })));

const LazyFallback = () => (
  <div className="rc-screen" style={{ display: 'grid', placeItems: 'center' }}>
    <div className="spinner" />
  </div>
);import { useDecks } from '../logic/useDecks';
import {
  moveItemToMix,
  saveBatchCustomDailySentences,
  saveBatchToCustomDeck,
  saveBatchToCustomWords,
} from '../logic/storage';
import { useSync } from '../logic/useSync';
import { TopBar } from '../ui/TopBar';
import { Sheet } from '../ui/Sheet';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/Confirm';
import { dueSession } from '../logic/srs';

export const DeckListPage = ({
  pageTitle,
  decks,
  onDeckClickOverride,
  headerAction,
  filterPredicate,
  hideCustomDecks,
  isStoriesPage,
}) => {
  const toast = useToast();
  const confirm = useConfirm();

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
  const [showTools, setShowTools] = useState(false);
  const fileInputRef = useRef(null);
  const { user: syncUser, forceSync } = useSync();

  const handleHeaderSync = () => {
    if (!syncUser) {
      toast.show('سجّل الدخول من «المزيد ← الإعدادات» لتفعيل المزامنة السحابية', 'error');
      return;
    }
    forceSync();
    toast.show('جاري المزامنة السحابية… ☁️');
  };

  const isPassageDeck = (d) => {
    if (!d || !d.sentences || d.sentences.length === 0) return false;
    return d.sentences.some((s) => s.contentType === 'passage' || (s.es && s.es.split(/\s+/).length > 25));
  };

  const handleDeckClick = (deck) => {
    if (onDeckClickOverride) onDeckClickOverride(deck);
    else if (isStoriesPage && isPassageDeck(deck)) setReadingStory(deck);
    else setSelectedDeck(deck);
  };

  const { allDecks: rawAllDecks, addCustomDeck, updateCustomDeck, deleteCustomDeck, toggleFavorite, isFavorite } =
    useDecks(decks);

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

  const isDaily = (deck) => {
    if (!deck) return false;
    if (deck.isDailyDeck || deck.isMainWordsDeck) return true;
    if (['daily_sentences_main', 'daily_sentences', 'daily', 'custom_words_main'].includes(deck.id)) return true;
    const titleAr = deck.title?.['ar-SA'] || (typeof deck.title === 'string' ? deck.title : '');
    const cleanTitle = (titleAr || '').replace(/\s+/g, ' ').trim();
    return cleanTitle === 'الجمل اليوميه' || cleanTitle === 'الجمل اليومية' || cleanTitle === 'مجموعة الكلمات';
  };

  const displayDecks = useMemo(() => {
    const filtered = (allDecks || []).filter((d) => {
      if (!cleanSearch) return true;
      const titleAr = normalizeText(d.title?.['ar-SA'] || (typeof d.title === 'string' ? d.title : ''));
      const titleEn = normalizeText(d.title?.['en-US'] || (typeof d.title === 'string' ? d.title : ''));
      const id = normalizeText(d.id || '');
      if (titleAr.includes(cleanSearch) || titleEn.includes(cleanSearch) || id.includes(cleanSearch)) return true;
      if (d.sentences && Array.isArray(d.sentences)) {
        return d.sentences.some((s) => {
          const es = normalizeText(s.es || s.translation || s.text || '');
          const ar = normalizeText(s.ar || s.text || '');
          return es.includes(cleanSearch) || ar.includes(cleanSearch);
        });
      }
      return false;
    });

    return filtered
      .map((deck) => {
        if (filterPredicate && deck.sentences) {
          return { ...deck, sentences: deck.sentences.filter(filterPredicate) };
        }
        return deck;
      })
      .filter((deck) => !filterPredicate || (deck.sentences && deck.sentences.length > 0))
      .sort((a, b) => {
        const aDaily = isDaily(a);
        const bDaily = isDaily(b);
        if (aDaily && !bDaily) return -1;
        if (!aDaily && bDaily) return 1;
        if (aDaily && bDaily) return 0;
        const aFav = isFavorite(a.id, a.title);
        const bFav = isFavorite(b.id, b.title);
        if (aFav && !bFav) return -1;
        if (!aFav && bFav) return 1;
        return 0;
      });
  }, [allDecks, cleanSearch, filterPredicate, isFavorite]);

  const getFilteredDeck = (deck) => {
    if (!deck) return deck;
    if (filterPredicate && deck.sentences) return { ...deck, sentences: deck.sentences.filter(filterPredicate) };
    return deck;
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isCsvOrTxt = /\.(csv|txt|tsv)$/i.test(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;

        if (isCsvOrTxt) {
          const lines = text.split('\n');
          const items = [];
          const clean = (val) => (val ? val.trim().replace(/^["']|["']$/g, '').trim() : '');

          lines.forEach((line) => {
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
              for (let i = 0; i < trimmed.length; i += 1) {
                const char = trimmed[i];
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
            } else if (trimmed.includes('=')) parts = trimmed.split('=');

            if (parts.length >= 2) {
              const es = clean(parts[0]);
              const ar = clean(parts[1]);
              if (es && ar) items.push({ es, ar });
            }
          });

          if (items.length > 0) {
            const baseName = file.name.replace(/\.[^/.]+$/, '');
            addCustomDeck({ title: { 'ar-SA': baseName, 'en-US': baseName }, sentences: items });
            toast.show(`تم استيراد ${items.length} بطاقة من الملف`, 'success');
            return;
          }
        }

        const data = JSON.parse(text);
        if (data && data.title && data.sentences) {
          addCustomDeck(data);
          toast.show('تم استيراد المجموعة بنجاح', 'success');
        } else if (Array.isArray(data)) {
          data.forEach((d) => {
            if (d.title && d.sentences) addCustomDeck(d);
          });
          toast.show('تم استيراد المجموعات بنجاح', 'success');
        } else {
          toast.show('ملف غير صالح', 'error');
        }
      } catch (err) {
        console.error('File parse error:', err);
        toast.show('تعذر قراءة الملف', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleExport = (deck) => {
    try {
      const jsonString = JSON.stringify(deck, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${deck?.title?.['en-US'] || deck?.title?.['ar-SA'] || 'deck'}_repite.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.show('تم تصدير الملف', 'success');
    } catch (e) {
      console.error(e);
      toast.show('تعذر التصدير', 'error');
    }
  };

  const handleConfirmCreate = () => {
    const trimmed = newDeckTitle.trim();
    if (!trimmed) {
      toast.show('اكتب اسم المجموعة', 'error');
      return;
    }
    addCustomDeck({ title: { 'ar-SA': trimmed, 'en-US': trimmed }, sentences: [] });
    setShowCreateModal(false);
    setNewDeckTitle('');
    toast.show('تم إنشاء المجموعة', 'success');
  };

  const handleSmartReview = () => {
    let reviewSentences = [];
    allDecks.forEach((d) => {
      if (isFavorite(d.id, d.title) || String(d.id).startsWith('custom_')) {
        if (d.sentences) reviewSentences.push(...d.sentences);
      }
    });
    if (filterPredicate) reviewSentences = reviewSentences.filter(filterPredicate);
    if (reviewSentences.length === 0) {
      toast.show('لا توجد كلمات مفضلة أو مخصصة للمراجعة', 'error');
      return;
    }
    setLearningDeck({
      id: 'smart_review',
      title: { 'ar-SA': 'مراجعة ذكية', 'en-US': 'Smart review' },
      sentences: reviewSentences.sort(() => Math.random() - 0.5).slice(0, 20),
    });
  };

  const handleDueReview = () => {
    const cards = dueSession(20);
    if (!cards.length) {
      toast.show('لا توجد بطاقات مستحقة الآن — استمر بالدراسة العادية', 'info');
      return;
    }
    setLearningDeck({ id: 'srs_due', title: { 'ar-SA': 'المستحقة للمراجعة' }, isSrsSession: true, sentences: cards });
  };

  if (readingStory) {
    return (
      <Suspense fallback={<LazyFallback />}>
        <StoryReadingPage
          story={readingStory}
          onBack={() => setReadingStory(null)}
          onDeleteDeck={(storyOrDeck) => {
            deleteCustomDeck(storyOrDeck);
            setReadingStory(null);
          }}
        />
      </Suspense>
    );
  }

  if (learningDeck) {
    return (
      <Suspense fallback={<LazyFallback />}>
        <LearningPage deck={learningDeck} onBack={() => setLearningDeck(null)} />
      </Suspense>
    );
  }

  return (
    <div className="rc-screen">
      <TopBar
        title={pageTitle}
        sub={`${displayDecks.length} مجموعة`}
        action={
          <div style={{ display: 'flex', gap: 2 }}>
            <button type="button" className="rc-iconbtn" onClick={handleHeaderSync} aria-label="مزامنة سحابية">
              <RefreshCw size={19} />
            </button>
            <button type="button" className="rc-iconbtn" onClick={() => setShowTools(true)} aria-label="أدوات ومجموعات">
              <Plus size={22} />
            </button>
          </div>
        }
      />

      <div className="rc-wrap" style={{ paddingTop: 10 }}>
        {headerAction && <div style={{ marginBottom: 12 }}>{headerAction}</div>}

        <div className="rc-search" style={{ marginBottom: 10 }}>
          <Search size={19} color="var(--ink-3)" />
          <input
            type="text"
            placeholder="ابحث عن مجموعة أو كلمة أو جملة…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            dir="auto"
          />
          {search && (
            <button type="button" className="rc-iconbtn" style={{ width: 32, height: 32 }} onClick={() => setSearch('')} aria-label="مسح">
              ✕
            </button>
          )}
        </div>

        <div className="rc-scroll-x" style={{ marginBottom: 14 }}>
          <button type="button" className="rc-chip rc-chip--purple" style={{ height: 36, cursor: 'pointer' }} onClick={handleSmartReview}>
            <Sparkles size={14} /> مراجعة ذكية
          </button>
          <button type="button" className="rc-chip rc-chip--brand" style={{ height: 36, cursor: 'pointer' }} onClick={handleDueReview}>
            <Play size={13} /> المستحقة
          </button>
          <button
            type="button"
            className="rc-chip"
            style={{ height: 36, cursor: 'pointer' }}
            onClick={() => setShowTools(true)}
          >
            <Plus size={14} /> إضافة
          </button>
        </div>

        {displayDecks.length === 0 ? (
          <EmptyState
            icon={<Search size={26} />}
            title={search ? 'لا نتائج' : 'لا توجد مجموعات'}
            text={search ? 'جرّب كلمة أخرى أو ابحث داخل البطاقات.' : 'أنشئ مجموعتك الأولى أو استورد ملفًا.'}
            action={
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => setShowTools(true)}>
                إنشاء أو استيراد
              </button>
            }
          />
        ) : (
          <div className="rc-stack rc-gap-10">
            {displayDecks.map((deck) => (
              <DeckCard
                key={deck.id || deck.title?.['ar-SA']}
                deck={deck}
                isDaily={isDaily(deck)}
                isFav={isFavorite(deck.id, deck.title)}
                onFavorite={() => toggleFavorite(deck.id, deck.title)}
                onOpen={() => handleDeckClick(deck)}
                onMenu={() => setSelectedDeck(deck)}
              />
            ))}
          </div>
        )}

        <div style={{ height: 12 }} />
      </div>

      {/* ---------- tools sheet (create / import / community) ---------- */}
      <Sheet open={showTools} onClose={() => setShowTools(false)} title="أضف محتوى" desc="أنشئ مجموعة أو استورد بطاقاتك">
        <div className="rc-card rc-card--flush">
          <button type="button" className="rc-row" onClick={() => { setShowTools(false); setShowCreateModal(true); }}>
            <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
              <FolderPlus size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">إنشاء مجموعة جديدة</div>
              <div className="rc-row__sub">ابدأ فارغًا وأضف البطاقات</div>
            </div>
          </button>

          <button type="button" className="rc-row" onClick={() => { setShowTools(false); setShowSmartImportModal(true); }}>
            <div className="rc-row__icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-ink)' }}>
              <Sparkles size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">استيراد ذكي</div>
              <div className="rc-row__sub">لصق من Quizlet أو Excel أو CSV</div>
            </div>
          </button>

          <button type="button" className="rc-row" onClick={() => { setShowTools(false); fileInputRef.current?.click(); }}>
            <div className="rc-row__icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
              <Upload size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">استيراد ملف</div>
              <div className="rc-row__sub">JSON أو CSV أو TXT</div>
            </div>
          </button>

          <button type="button" className="rc-row" onClick={() => { setShowTools(false); setShowCommunityModal(true); }}>
            <div className="rc-row__icon" style={{ background: 'var(--purple-soft)', color: 'var(--purple-ink)' }}>
              <Globe size={18} />
            </div>
            <div className="rc-row__main">
              <div className="rc-row__title">تصفح المجموعات المشتركة</div>
              <div className="rc-row__sub">مجموعات رفعها مستخدمون آخرون</div>
            </div>
          </button>
        </div>
      </Sheet>

      {/* ---------- create deck sheet ---------- */}
      <Sheet open={showCreateModal} onClose={() => setShowCreateModal(false)} title="مجموعة جديدة" desc="اختر اسمًا واضحًا للمجموعة">
        <input
          className="rc-input"
          value={newDeckTitle}
          onChange={(e) => setNewDeckTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleConfirmCreate()}
          placeholder="مثال: أهم كلمات السفر"
          autoFocus
          style={{ marginBottom: 12 }}
        />
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="rc-btn rc-btn--primary rc-btn--block" onClick={handleConfirmCreate}>
            إنشاء
          </button>
          <button type="button" className="rc-btn rc-btn--ghost rc-btn--block" onClick={() => setShowCreateModal(false)}>
            إلغاء
          </button>
        </div>
      </Sheet>

      <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".json,.csv,.txt,.tsv" onChange={handleImport} />

      <DeckOptionsModal
        isOpen={!!selectedDeck}
        onClose={() => setSelectedDeck(null)}
        deckTitle={selectedDeck?.title ? selectedDeck?.title?.['ar-SA'] || selectedDeck?.title?.['en-US'] || '' : ''}
        isFav={selectedDeck ? isFavorite(selectedDeck.id, selectedDeck.title) : false}
        onToggleFavorite={() => {
          if (selectedDeck) toggleFavorite(selectedDeck.id, selectedDeck.title);
        }}
        onAddCards={() => {
          const target = allDecks.find((d) => d.id === selectedDeck.id) || selectedDeck;
          setAddCardTarget(target);
          setShowAddCardModal(true);
          setSelectedDeck(null);
        }}
        onEditDeck={() => {
          const originalDeck = allDecks.find((d) => d.id === selectedDeck.id) || selectedDeck;
          setEditingDeck(originalDeck);
          setSelectedDeck(null);
        }}
        onStudyFull={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          if (isStoriesPage && isPassageDeck(studyDeck)) setReadingStory(studyDeck);
          else setLearningDeck(studyDeck);
          setSelectedDeck(null);
        }}
        onStudyHard={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          const hardSentences = (studyDeck?.sentences || []).slice(0, Math.max(1, Math.floor((studyDeck?.sentences || []).length / 2)));
          setLearningDeck({ ...studyDeck, sentences: hardSentences });
          setSelectedDeck(null);
        }}
        onRandomTest={() => {
          const studyDeck = getFilteredDeck(selectedDeck);
          setLearningDeck({ ...studyDeck, sentences: [...(studyDeck?.sentences || [])].sort(() => Math.random() - 0.5) });
          setSelectedDeck(null);
        }}
        onExportDeck={() => {
          if (selectedDeck) {
            handleExport(selectedDeck);
            setSelectedDeck(null);
          }
        }}
        onPublishDeck={async () => {
          if (!selectedDeck) return;
          try {
            const { uploadDeckToCloud } = await import('../logic/cloud');
            const deckName = selectedDeck.title?.['ar-SA'] || selectedDeck.title?.['en-US'] || 'المجموعة';
            await uploadDeckToCloud(selectedDeck);
            toast.show(`تم رفع «${deckName}» إلى السحابة ☁️`, 'success');
            setSelectedDeck(null);
          } catch (err) {
            console.error(err);
            toast.show('تعذر الرفع: ' + err.message, 'error');
          }
        }}
        onMoveAllToMix={async () => {
          if (!selectedDeck?.sentences) return;
          const ok = await confirm({
            title: 'نقل إلى mix',
            body: 'سيتم نقل جميع البطاقات إلى مجموعة mix مع إزالة المكرر.',
            confirmLabel: 'نقل',
          });
          if (!ok) return;
          selectedDeck.sentences.forEach((s) => moveItemToMix(selectedDeck.id, s));
          toast.show('تم النقل إلى mix 🔀', 'success');
          setSelectedDeck(null);
        }}
        onDeleteDeck={async () => {
          if (!selectedDeck) return;
          const title = selectedDeck.title?.['ar-SA'] || selectedDeck.title?.['en-US'] || 'هذه المجموعة';
          const ok = await confirm({
            title: 'حذف المجموعة',
            body: `سيتم حذف «${title}» وجميع بطاقاتها نهائيًا.`,
            danger: true,
            confirmLabel: 'حذف نهائي',
          });
          if (!ok) return;
          deleteCustomDeck(selectedDeck);
          setSelectedDeck(null);
          toast.show('تم حذف المجموعة', 'success');
        }}
      />

      <CommunityDecksModal
        isOpen={showCommunityModal}
        onClose={() => setShowCommunityModal(false)}
        onDownload={(deck) => addCustomDeck(deck)}
      />

      <SmartImportModal
        isOpen={showSmartImportModal}
        onClose={() => setShowSmartImportModal(false)}
        onImport={(newDeck) => {
          addCustomDeck(newDeck);
          setShowSmartImportModal(false);
        }}
      />

      {editingDeck && (
        <EditDeckModal
          deck={editingDeck}
          onClose={() => setEditingDeck(null)}
          onSave={(updatedDeck) => {
            if (updatedDeck.id && String(updatedDeck.id).startsWith('custom_')) updateCustomDeck(updatedDeck);
            else addCustomDeck(updatedDeck);
            setEditingDeck(null);
          }}
          onDelete={(id) => {
            deleteCustomDeck(id);
            setEditingDeck(null);
          }}
        />
      )}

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
            saveBatchToCustomDeck(addCardTarget.id, addCardTarget?.title?.['ar-SA'], itemsArray);
          } else {
            saveBatchCustomDailySentences(itemsArray);
          }
          toast.show(`تمت إضافة ${itemsArray.length} بطاقة ✨`, 'success');
        }}
      />
    </div>
  );
};
