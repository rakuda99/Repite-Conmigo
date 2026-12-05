import React, { useState } from 'react';
import { Search, Volume2, Mic, Plus, Loader, ChevronDown, ChevronUp, BookOpen, RefreshCw, Wand2, Loader2, ArrowRight } from 'lucide-react';
import { playTTS, startSTT } from '../logic/speech';
import { calculateSimilarity } from '../logic/levenshtein';
import { useVerbs } from '../logic/useVerbs';
import { useDecks } from '../logic/useDecks';
import { generateVerbDetails } from '../logic/aiGenerator';
import { getGroqApiKey } from '../logic/pronunciationEvaluator';
import { useNavigate } from 'react-router-dom';
import { getVerbExamples } from '../data/verbExamples';
import { WordTranslationModal } from '../components/WordTranslationModal';
import { translateSpanishWord, cleanSpanishWord } from '../logic/wordTranslator';
import { saveWordToCustomWords } from '../logic/storage';

const PronounceablePhrase = ({ phrase, meanings, onWordClick }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState(null);

  const handleListen = (e) => {
    e.stopPropagation();
    const phraseWithPauses = phrase.split(' ').join('. ');
    playTTS(phraseWithPauses, 'es-ES');
  };

  const handleSpeak = (e) => {
    e.stopPropagation();
    if (isRecording) return;
    setIsRecording(true);
    setScore(null);

    startSTT('es-ES', 
      (text, isFinal) => {
        if (isFinal) {
          const sim = calculateSimilarity(phrase, text);
          setScore(sim);
        }
      },
      (err) => {
        console.error("STT Error:", err);
        setIsRecording(false);
      },
      () => {
        setIsRecording(false);
      }
    );
  };

  let scoreClass = '';
  if (score !== null) {
    if (score >= 80) scoreClass = 'score-good';
    else if (score >= 50) scoreClass = 'score-ok';
    else scoreClass = 'score-bad';
  }

  const words = phrase.split(' ');

  return (
    <div className="phrase-container">
      <div className="phrase-words">
        {words.map((w, i) => (
          <div 
            key={i} 
            className="word-column"
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation();
              if (onWordClick) onWordClick(w);
            }}
            title="انقر لترجمة وحفظ الكلمة في مجموعة الكلمات ⭐"
          >
            <span className={`phrase-word word-${i}`}>{w}</span>
            {meanings && meanings[i] && (
              <span className={`word-meaning-small meaning-${i}`}>{meanings[i]}</span>
            )}
          </div>
        ))}
      </div>
      
      <div className="phrase-actions">
        <button className="icon-btn action-listen" onClick={handleListen} title="استمع للسلسلة">
          <Volume2 size={24} />
        </button>
        <button className={`icon-btn action-speak ${isRecording ? 'recording' : ''}`} onClick={handleSpeak} title="انطق السلسلة">
          <Mic size={24} />
        </button>
        {score !== null && (
          <div className={`phrase-score ${scoreClass}`}>
            {score}%
          </div>
        )}
      </div>
    </div>
  );
};

const VerbExampleItem = ({ tenseLabel, tenseClass, verbForm, sentence, onRefresh, onWordClick }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState(null);
  const [isRotating, setIsRotating] = useState(false);

  if (!sentence || !sentence.es) return null;

  const handleListen = (e) => {
    e.stopPropagation();
    playTTS(sentence.es, 'es-ES');
  };

  const handleSpeak = (e) => {
    e.stopPropagation();
    if (isRecording) return;
    setIsRecording(true);
    setScore(null);

    startSTT('es-ES',
      (text, isFinal) => {
        if (isFinal) {
          const sim = calculateSimilarity(sentence.es, text);
          setScore(sim);
        }
      },
      (err) => {
        console.error("STT Error:", err);
        setIsRecording(false);
      },
      () => {
        setIsRecording(false);
      }
    );
  };

  const handleItemRefresh = (e) => {
    e.stopPropagation();
    setIsRotating(true);
    setTimeout(() => setIsRotating(false), 400);
    if (onRefresh) onRefresh();
  };

  const handleMouseUp = () => {
    const selection = window.getSelection();
    const selText = selection?.toString().trim();
    if (selText && selText.length >= 2 && selText.length <= 40 && onWordClick) {
      onWordClick(selText);
    }
  };

  const renderClickableSpanish = (text) => {
    if (!text) return null;
    const words = text.split(/\s+/).filter(Boolean);
    return (
      <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '3px 6px', alignItems: 'center' }}>
        {words.map((w, idx) => (
          <span
            key={idx}
            onClick={(e) => {
              e.stopPropagation();
              if (onWordClick) onWordClick(w);
            }}
            style={{
              cursor: 'pointer',
              padding: '1px 6px',
              borderRadius: '6px',
              transition: 'all 0.15s ease',
              backgroundColor: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.25)';
              e.currentTarget.style.borderColor = '#38bdf8';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.2)';
              e.currentTarget.style.transform = 'none';
            }}
            title="انقر لترجمة وحفظ الكلمة في مجموعة الكلمات ⭐"
          >
            {w}
          </span>
        ))}
      </span>
    );
  };

  let scoreClass = '';
  if (score !== null) {
    if (score >= 80) scoreClass = 'score-good';
    else if (score >= 50) scoreClass = 'score-ok';
    else scoreClass = 'score-bad';
  }

  return (
    <div className={`verb-example-row tense-${tenseClass}`}>
      <div className="example-badge-col">
        <span className={`tense-badge badge-${tenseClass}`}>{tenseLabel}</span>
        <span 
          className="verb-form-highlight"
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            if (onWordClick) onWordClick(verbForm);
          }}
          title="انقر لترجمة وحفظ هذا الفعل في مجموعة الكلمات ⭐"
        >
          {verbForm}
        </span>
      </div>

      <div className="example-content-col" onMouseUp={handleMouseUp}>
        <div className="example-es" dir="ltr">{renderClickableSpanish(sentence.es)}</div>
        <div className="example-ar" dir="rtl">{sentence.ar}</div>
      </div>

      <div className="example-actions-col">
        <button 
          type="button"
          className="icon-btn" 
          onClick={handleListen} 
          title="استمع للجملة"
        >
          <Volume2 size={18} />
        </button>
        <button 
          type="button"
          className={`icon-btn ${isRecording ? 'recording' : ''}`} 
          onClick={handleSpeak} 
          title="انطق الجملة وتدرب"
        >
          <Mic size={18} />
        </button>
        {onRefresh && (
          <button 
            type="button"
            className={`icon-btn btn-refresh-single ${isRotating ? 'spinning' : ''}`} 
            onClick={handleItemRefresh} 
            title="تغيير هذا المثال (مثال آخر لهذا الزمن)"
          >
            <RefreshCw size={16} />
          </button>
        )}
        {score !== null && (
          <div className={`example-score-badge ${scoreClass}`}>
            {score}%
          </div>
        )}
      </div>
    </div>
  );
};

const VerbCard = ({ verb, onWordClick }) => {
  const [showExamples, setShowExamples] = useState(false);
  const [globalIndex, setGlobalIndex] = useState(0);
  const [infinitiveOffset, setInfinitiveOffset] = useState(0);
  const [pastOffset, setPastOffset] = useState(0);
  const [presentOffset, setPresentOffset] = useState(0);
  const [futureOffset, setFutureOffset] = useState(0);
  const [isRotating, setIsRotating] = useState(false);

  const handleNextAll = (e) => {
    e.stopPropagation();
    setIsRotating(true);
    setTimeout(() => setIsRotating(false), 400);
    setGlobalIndex(prev => prev + 1);
    setInfinitiveOffset(0);
    setPastOffset(0);
    setPresentOffset(0);
    setFutureOffset(0);
  };

  const total = getVerbExamples(verb, 0)?.totalVariations || 3;
  const currentSetNum = (globalIndex % total) + 1;

  const infinitiveExample = getVerbExamples(verb, globalIndex + infinitiveOffset)?.infinitive;
  const pastExample = getVerbExamples(verb, globalIndex + pastOffset)?.past;
  const presentExample = getVerbExamples(verb, globalIndex + presentOffset)?.present;
  const futureExample = getVerbExamples(verb, globalIndex + futureOffset)?.future;

  const phrase = `${verb.infinitive} ${verb.past} ${verb.present} ${verb.future}`;

  return (
    <div className="verb-card sequence-card">
      <div className="verb-header sequence-header">
        <span className="verb-number">#{verb.id}</span>
        <span className="verb-meaning">{verb.meaning}</span>
      </div>
      
      <div className="verb-sequence">
        <PronounceablePhrase 
          phrase={phrase} 
          meanings={[verb.meaning, verb.past_meaning, verb.present_meaning, verb.future_meaning]}
          onWordClick={onWordClick}
        />
      </div>

      <div className="verb-examples-wrapper">
        <div className="verb-examples-bar">
          <button 
            type="button"
            className={`verb-examples-toggle ${showExamples ? 'active' : ''}`}
            onClick={() => setShowExamples(!showExamples)}
          >
            <BookOpen size={16} />
            <span>{showExamples ? 'إخفاء أمثلة الجمل' : 'أمثلة الجمل وتدريب النطق 💡'}</span>
            {showExamples ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showExamples && (
            <button
              type="button"
              className={`verb-refresh-btn ${isRotating ? 'spinning' : ''}`}
              onClick={handleNextAll}
              title="تغيير جميع الأمثلة لمجموعة أخرى"
            >
              <RefreshCw size={15} />
              <span>أمثلة أخرى ({currentSetNum}/{total})</span>
            </button>
          )}
        </div>

        {showExamples && (
          <div className="verb-examples-container">
            <VerbExampleItem 
              tenseLabel="المصدر" 
              tenseClass="infinitive"
              verbForm={verb.infinitive} 
              sentence={infinitiveExample} 
              onRefresh={() => setInfinitiveOffset(prev => prev + 1)}
              onWordClick={onWordClick}
            />
            <VerbExampleItem 
              tenseLabel="الماضي" 
              tenseClass="past"
              verbForm={verb.past} 
              sentence={pastExample} 
              onRefresh={() => setPastOffset(prev => prev + 1)}
              onWordClick={onWordClick}
            />
            <VerbExampleItem 
              tenseLabel="الحاضر" 
              tenseClass="present"
              verbForm={verb.present} 
              sentence={presentExample} 
              onRefresh={() => setPresentOffset(prev => prev + 1)}
              onWordClick={onWordClick}
            />
            <VerbExampleItem 
              tenseLabel="المستقبل" 
              tenseClass="future"
              verbForm={verb.future} 
              sentence={futureExample} 
              onRefresh={() => setFutureOffset(prev => prev + 1)}
              onWordClick={onWordClick}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export const VerbsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [verbsInput, setVerbsInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');

  // Word Translation Modal State (when clicking any word in examples/cards)
  const [selectedWord, setSelectedWord] = useState('');
  const [selectedWordTranslation, setSelectedWordTranslation] = useState('');
  const [isWordTranslating, setIsWordTranslating] = useState(false);
  const [showWordModal, setShowWordModal] = useState(false);

  // Manual word addition tab state in FAB modal
  const [addModalTab, setAddModalTab] = useState('word'); // 'word' | 'verb'
  const [manualWordEs, setManualWordEs] = useState('');
  const [manualWordAr, setManualWordAr] = useState('');
  const [isTranslatingManual, setIsTranslatingManual] = useState(false);

  const handleWordClick = async (rawWord) => {
    const clean = cleanSpanishWord(rawWord);
    if (!clean) return;

    setSelectedWord(clean);
    setSelectedWordTranslation('');
    setIsWordTranslating(true);
    setShowWordModal(true);

    playTTS(clean, 'es-ES', null, 0.9);

    try {
      const trans = await translateSpanishWord(clean);
      setSelectedWordTranslation(trans);
    } catch (e) {
      setSelectedWordTranslation('ترجمة غير متوفرة');
    } finally {
      setIsWordTranslating(false);
    }
  };

  const handleSaveWordForReview = () => {
    if (!selectedWord) return;
    saveWordToCustomWords(selectedWord, selectedWordTranslation);
    setShowWordModal(false);
    alert(`تم حفظ الكلمة "${selectedWord}" في (مجموعة الكلمات) بنجاح ⭐`);
  };

  const handleQuickTranslateManual = async () => {
    const cleanEs = manualWordEs.trim();
    if (!cleanEs) {
      alert('يرجى كتابة الكلمة بالإسبانية أولاً.');
      return;
    }
    setIsTranslatingManual(true);
    try {
      const trans = await translateSpanishWord(cleanEs);
      if (trans && trans !== 'ترجمة غير متوفرة') {
        setManualWordAr(trans);
      } else {
        alert('تعذر جلب الترجمة تلقائياً، يرجى كتابتها يدوياً.');
      }
    } catch (e) {
      alert('خطأ أثناء جلب الترجمة.');
    } finally {
      setIsTranslatingManual(false);
    }
  };

  const handleSaveManualWord = async (e) => {
    e?.preventDefault();
    const cleanEs = manualWordEs.trim();
    let cleanAr = manualWordAr.trim();

    if (!cleanEs) {
      alert('الرجاء إدخال الكلمة بالإسبانية.');
      return;
    }

    if (!cleanAr) {
      setIsTranslatingManual(true);
      try {
        const trans = await translateSpanishWord(cleanEs);
        if (trans && trans !== 'ترجمة غير متوفرة') {
          cleanAr = trans;
          setManualWordAr(trans);
        }
      } catch (e) {}
      setIsTranslatingManual(false);
    }

    saveWordToCustomWords(cleanEs, cleanAr || cleanEs);
    alert(`تم حفظ الكلمة "${cleanEs}" في (مجموعة الكلمات) بنجاح ⭐`);
    setManualWordEs('');
    setManualWordAr('');
    setShowAddModal(false);
  };
  
  const { allVerbs, addCustomVerbs } = useVerbs();
  const { addCustomDeck } = useDecks([]);
  const navigate = useNavigate();

  const handleGenerate = async () => {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
      alert("الرجاء إضافة مفتاح Groq API في شاشة الإعدادات أولاً.");
      navigate('/settings');
      return;
    }

    const verbsList = verbsInput
      .split(/[\n,]+/)
      .map(v => v.trim().toLowerCase())
      .filter(v => v.length > 0);

    if (verbsList.length === 0) return;

    const existingVerbsSet = new Set(allVerbs.map(v => v.infinitive.toLowerCase()));
    const newVerbsToProcess = verbsList.filter(v => !existingVerbsSet.has(v));

    if (newVerbsToProcess.length === 0) {
      alert("جميع الأفعال المدخلة موجودة مسبقاً!");
      return;
    }

    setIsGenerating(true);
    setShowAddModal(false);

    const generatedVerbs = [];
    const generatedSentences = [];

    try {
      for (let i = 0; i < newVerbsToProcess.length; i++) {
        const v = newVerbsToProcess[i];
        setProgressMsg(`جاري معالجة الفعل (${i + 1}/${newVerbsToProcess.length}): ${v}`);
        
        const details = await generateVerbDetails(apiKey, v);
        
        generatedVerbs.push({
          infinitive: v,
          meaning: details.infinitive_meaning,
          past: details.past,
          past_meaning: details.past_meaning,
          present: details.present,
          present_meaning: details.present_meaning,
          future: details.future,
          future_meaning: details.future_meaning
        });

        if (details.sentences && Array.isArray(details.sentences)) {
          details.sentences.forEach(s => {
            generatedSentences.push({
              id: Date.now().toString() + Math.random().toString(36).substring(7),
              es: s.sentence,
              ar: s.translation
            });
          });
        }
      }

      addCustomVerbs(generatedVerbs);

      if (generatedSentences.length > 0) {
        addCustomDeck({
          id: 'custom_verbs_deck_' + Date.now(),
          title: { 'ar-SA': 'الأفعال المخصصة (جديد)', 'en-US': 'Custom Verbs (New)' },
          description: 'جمل تم توليدها للأفعال المضافة حديثاً.',
          sentences: generatedSentences
        });
      }

      alert("تمت الإضافة بنجاح!");
      setVerbsInput('');
    } catch (error) {
      alert("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي: " + error.message);
    } finally {
      setIsGenerating(false);
      setProgressMsg('');
    }
  };

  const filteredVerbs = allVerbs.filter(v => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    if (v.infinitive.toLowerCase().includes(term) || v.meaning.includes(term)) return true;
    if (v.past && v.past.toLowerCase().includes(term)) return true;
    if (v.present && v.present.toLowerCase().includes(term)) return true;
    if (v.future && v.future.toLowerCase().includes(term)) return true;
    const examples = getVerbExamples(v);
    if (examples) {
      if (examples.infinitive && (examples.infinitive.es.toLowerCase().includes(term) || examples.infinitive.ar.includes(term))) return true;
      if (examples.past && (examples.past.es.toLowerCase().includes(term) || examples.past.ar.includes(term))) return true;
      if (examples.present && (examples.present.es.toLowerCase().includes(term) || examples.present.ar.includes(term))) return true;
      if (examples.future && (examples.future.es.toLowerCase().includes(term) || examples.future.ar.includes(term))) return true;
    }
    return false;
  });

  return (
    <div className="page-container verbs-page">
      <header
        className="page-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 60,
          alignItems: 'center',
          gap: 10,
          margin: 0,
          padding: '4px 0 12px',
          background: 'var(--bg)',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <button type="button" className="rc-iconbtn" onClick={() => navigate(-1)} aria-label="رجوع">
          <ArrowRight size={22} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>تصريف الأفعال</h1>
          <p className="rc-sub" style={{ fontSize: '0.76rem', marginTop: 2 }}>
            أربعة أزمنة · أمثلة · تدريب على النطق
          </p>
        </div>
      </header>

      <div className="search-container-wrapper" style={{ top: 62 }}>
        <div className="search-container">
          <Search className="search-icon" size={20} />
          <input 
            type="text" 
            placeholder="ابحث عن فعل بالإسبانية أو معناه بالعربية..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="verbs-grid">
        {filteredVerbs.map(verb => (
          <VerbCard key={verb.id} verb={verb} onWordClick={handleWordClick} />
        ))}
        {filteredVerbs.length === 0 && (
          <div className="no-results">
            لم يتم العثور على أفعال مطابقة لبحثك.
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <button 
        className="fab-button"
        style={{
          position: 'fixed',
          bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))',
          left: '20px',
          backgroundColor: 'var(--brand)',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: '58px',
          height: '58px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 10px 24px var(--brand-ring)',
          cursor: 'pointer',
          zIndex: 100
        }}
        onClick={() => setShowAddModal(true)}
      >
        <Plus size={30} />
      </button>

      {/* Word Translation Modal (Clickable Word in Examples/Cards) */}
      {showWordModal && (
        <WordTranslationModal
          isOpen={showWordModal}
          onClose={() => setShowWordModal(false)}
          word={selectedWord}
          translation={selectedWordTranslation}
          isLoading={isWordTranslating}
          deckTitle="تصريف الأفعال"
          onPlayNormal={() => playTTS(selectedWord, 'es-ES', null, 1.0)}
          onPlaySlow={() => playTTS(selectedWord, 'es-ES', null, 0.6)}
          onSaveWord={handleSaveWordForReview}
        />
      )}

      {/* Add Modal (Words or Verbs) */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '460px', width: '92%', borderRadius: '20px' }} dir="rtl">
            
            {/* Tabs Selector */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', backgroundColor: 'rgba(0,0,0,0.2)', padding: '4px', borderRadius: '12px' }}>
              <button
                type="button"
                onClick={() => setAddModalTab('word')}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: addModalTab === 'word' ? '#10b981' : 'transparent',
                  color: addModalTab === 'word' ? 'white' : 'var(--text-muted)',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                📚 إضافة كلمة للمجموعة
              </button>
              <button
                type="button"
                onClick={() => setAddModalTab('verb')}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: addModalTab === 'verb' ? '#1cb0f6' : 'transparent',
                  color: addModalTab === 'verb' ? 'white' : 'var(--text-muted)',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                🤖 توليد أفعال بالذكاء
              </button>
            </div>

            {addModalTab === 'word' ? (
              <form onSubmit={handleSaveManualWord}>
                <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-main)', fontSize: '1.2rem' }}>
                  إضافة كلمة إلى مجموعة الكلمات ⭐
                </h3>
                <p style={{ margin: '0 0 16px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  سيتم حفظ هذه الكلمة وترجمتها في تبويب الكلمات لمراجعتها كبطاقة فلاش كارد.
                </p>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-main)' }}>
                    الكلمة بالإسبانية:
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={manualWordEs}
                    onChange={e => setManualWordEs(e.target.value)}
                    placeholder="مثال: familia, escuela, amigo"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--background)',
                      color: 'var(--text-main)',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                    autoFocus
                  />
                </div>

                <div style={{ marginBottom: '14px', display: 'flex', justifyContent: 'flex-start' }}>
                  <button
                    type="button"
                    onClick={handleQuickTranslateManual}
                    disabled={isTranslatingManual || !manualWordEs.trim()}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      backgroundColor: 'rgba(56, 189, 248, 0.1)',
                      color: '#38bdf8',
                      cursor: (isTranslatingManual || !manualWordEs.trim()) ? 'not-allowed' : 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {isTranslatingManual ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
                    <span>ترجمة سحرية تلقائية</span>
                  </button>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-main)' }}>
                    الترجمة بالعربية:
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={manualWordAr}
                    onChange={e => setManualWordAr(e.target.value)}
                    placeholder="مثال: عائلة، مدرسة، صديق"
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--background)',
                      color: 'var(--text-main)',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid var(--border)', backgroundColor: 'transparent', color: 'var(--text-main)', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    إلغاء
                  </button>
                  <button 
                    type="submit"
                    style={{ padding: '10px 20px', borderRadius: '12px', border: 'none', backgroundColor: '#10b981', color: 'white', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 3px 0 #059669' }}
                  >
                    حفظ في مجموعة الكلمات ⭐
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-main)' }}>إضافة وتوليد أفعال جديدة</h3>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  أدخل الأفعال الإسبانية مفصولة بفاصلة أو كل فعل في سطر جديد.
                </p>
                <textarea 
                  value={verbsInput}
                  onChange={(e) => setVerbsInput(e.target.value)}
                  placeholder="مثال: comer, vivir, hablar"
                  style={{
                    width: '100%',
                    height: '140px',
                    padding: '12px',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--background)',
                    color: 'var(--text-main)',
                    fontSize: '1rem',
                    marginBottom: '16px',
                    resize: 'vertical',
                    direction: 'ltr',
                    boxSizing: 'border-box'
                  }}
                />
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid var(--border)', backgroundColor: 'transparent', color: 'var(--text-main)', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    إلغاء
                  </button>
                  <button 
                    type="button"
                    onClick={handleGenerate}
                    style={{ padding: '10px 18px', borderRadius: '12px', border: 'none', backgroundColor: '#1cb0f6', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    توليد بالذكاء الاصطناعي
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading Modal */}
      {isGenerating && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            <Loader className="spinner" size={40} color="#1cb0f6" />
            <h3 style={{ color: 'var(--text-main)' }}>جاري المعالجة...</h3>
            <p style={{ color: 'var(--text-muted)' }}>{progressMsg}</p>
          </div>
        </div>
      )}

      <style>{`
        .spinner {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
