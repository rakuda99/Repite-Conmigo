import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Mic, Eye, EyeOff, ChevronLeft, ChevronRight, Volume2, ArrowLeftRight, Trash2, Check, Edit2, Sparkles, RotateCw, RotateCcw, CornerUpLeft, FolderInput, Square } from 'lucide-react';
import { playTTS, startSTT } from '../logic/speech';
import { evaluatePronunciation } from '../logic/pronunciationEvaluator';
import { motion, AnimatePresence } from 'framer-motion';
import { updateItemInCustomDeck, deleteItemFromCustomDeck, moveItemToMix, hideItemTemporarily, saveWordToDeck, saveWordToCustomWords } from '../logic/storage';
import { getDynamicExamples } from '../logic/sentenceGenerator';
import { WordTranslationModal } from '../components/WordTranslationModal';
import { translateSpanishWord, cleanSpanishWord } from '../logic/wordTranslator';

export const LearningPage = ({ deck, onBack }) => {
  const [localDeck, setLocalDeck] = useState(deck);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [_transcript, setTranscript] = useState('');
  const [_score, setScore] = useState(null);
  const [userAudioUrl, setUserAudioUrl] = useState(null);
  const [evalResult, setEvalResult] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingStreamRef = useRef(null);
  const [mode, setMode] = useState(() => {
    return localStorage.getItem('repite_default_mode') || 'es-ar';
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  const [showExampleBox, setShowExampleBox] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [dynamicExamples, setDynamicExamples] = useState([]);
  const [isExamplesLoading, setIsExamplesLoading] = useState(false);

  // Word translation & saving modal states
  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedWordTranslation, setSelectedWordTranslation] = useState('');
  const [isWordTranslating, setIsWordTranslating] = useState(false);
  const [showWordModal, setShowWordModal] = useState(false);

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

  const renderClickableSpanishText = (text) => {
    if (!text) return null;
    const words = text.split(/\s+/).filter(Boolean);
    return (
      <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '6px 8px', justifyContent: 'center', alignItems: 'center' }}>
        {words.map((w, idx) => (
          <span
            key={idx}
            onClick={(e) => {
              e.stopPropagation();
              handleWordClick(w);
            }}
            style={{
              cursor: 'pointer',
              padding: '2px 8px',
              borderRadius: '8px',
              transition: 'all 0.15s ease',
              backgroundColor: 'rgba(2, 132, 199, 0.08)',
              border: '1px solid rgba(2, 132, 199, 0.22)',
              display: 'inline-block'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#e0f2fe';
              e.currentTarget.style.borderColor = '#0284c7';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(2, 132, 199, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(2, 132, 199, 0.22)';
              e.currentTarget.style.transform = 'none';
            }}
            title="انقر لترجمة وحفظ الكلمة للمراجعة ⭐"
          >
            {w}
          </span>
        ))}
      </span>
    );
  };

  const sentences = localDeck?.sentences || [];
  const currentItem = sentences[currentIndex] || {};
  const total = sentences.length || 1;
  const progressPercent = ((currentIndex + 1) / total) * 100;
  const isCustom = String(localDeck?.id).startsWith('custom_');

  // Load dynamic examples when user opens example box or card changes
  useEffect(() => {
    let isCancelled = false;
    if (showExampleBox && currentItem) {
      const wordEs = currentItem.es || currentItem.translation || '';
      const wordAr = currentItem.ar || currentItem.text || '';
      if (wordEs) {
        setIsExamplesLoading(true);
        getDynamicExamples(wordEs, wordAr).then((exs) => {
          if (!isCancelled && exs && exs.length > 0) {
            setDynamicExamples(exs);
            setExampleIndex(0);
            setIsExamplesLoading(false);
          }
        }).catch(() => {
          if (!isCancelled) setIsExamplesLoading(false);
        });
      }
    }
    return () => { isCancelled = true; };
  }, [showExampleBox, currentIndex, currentItem]);

  const currentExamples = dynamicExamples.length > 0 
    ? dynamicExamples 
    : (currentItem.exampleList && currentItem.exampleList.length > 0 ? currentItem.exampleList : []);


  const cleanupRecording = () => {
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch (e) {}
    }
    if (recordingStreamRef.current) {
      try {
        recordingStreamRef.current.getTracks().forEach(t => t.stop());
      } catch (e) {}
      recordingStreamRef.current = null;
    }
  };

  const resetCardState = () => {
    setShowAnswer(false);
    setTranscript('');
    setScore(null);
    setIsEditing(false);
    setShowExampleBox(false);
    setExampleIndex(0);
    setUserAudioUrl(null);
    setEvalResult(null);
    setIsEvaluating(false);
    cleanupRecording();
  };

  useEffect(() => {
    return () => cleanupRecording();
  }, []);

  const handleToggleMode = () => {
    setMode(prev => prev === 'ar-es' ? 'es-ar' : 'ar-es');
    resetCardState();
  };

  const handleNext = () => {
    if (currentIndex < total - 1) {
      setCurrentIndex(currentIndex + 1);
      resetCardState();
    } else {
      cleanupRecording();
      onBack();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      resetCardState();
    }
  };

  const handleDeleteCard = () => {
    if (window.confirm('هل أنت متأكد من مسح هذه البطاقة نهائياً؟')) {
      const cardToDelete = currentItem;
      const cardEs = (cardToDelete?.es || cardToDelete?.text || cardToDelete?.translation || '').trim().toLowerCase();
      
      deleteItemFromCustomDeck(localDeck.id, cardToDelete, currentIndex, localDeck);
      
      // Remove this card and any duplicate of it from the current session
      const newSentences = sentences.filter((s, idx) => {
        if (idx === currentIndex) return false;
        const sEs = (s.es || s.text || s.translation || '').trim().toLowerCase();
        if (cardEs && sEs === cardEs) return false;
        return true;
      });

      setLocalDeck({ ...localDeck, sentences: newSentences });
      
      if (currentIndex >= newSentences.length && newSentences.length > 0) {
        setCurrentIndex(newSentences.length - 1);
      }
      resetCardState();
    }
  };

  const handleMoveToMix = () => {
    if (window.confirm('هل تريد نقل هذه البطاقة إلى مجموعة mix وحذفها من هنا وإزالة المكرر؟')) {
      const res = moveItemToMix(localDeck.id, currentItem, currentIndex);
      if (res.success) {
        const newSentences = [...sentences];
        newSentences.splice(currentIndex, 1);
        setLocalDeck({ ...localDeck, sentences: newSentences });

        if (res.isDuplicate) {
          alert('تم نقل البطاقة إلى مجموعة mix! (كانت مكررة وتم الحفاظ على نسخة واحدة بدون تكرار) 🔀');
        } else {
          alert('تم نقل البطاقة إلى مجموعة mix بنجاح وحذف المكرر! 🔀');
        }

        if (currentIndex >= newSentences.length && newSentences.length > 0) {
          setCurrentIndex(newSentences.length - 1);
        }
        resetCardState();
      }
    }
  };

  const handleHideTemporarily = () => {
    hideItemTemporarily(currentItem);
    const newSentences = [...sentences];
    newSentences.splice(currentIndex, 1);
    setLocalDeck({ ...localDeck, sentences: newSentences });
    alert('تم إخفاء الكلمة مؤقتاً (تم الحفظ) 💤');
    if (currentIndex >= newSentences.length && newSentences.length > 0) {
      setCurrentIndex(newSentences.length - 1);
    }
    resetCardState();
  };

  const handleSaveEdit = () => {
    updateItemInCustomDeck(localDeck.id, currentIndex, editValue);
    const newSentences = [...sentences];
    newSentences[currentIndex] = { ...newSentences[currentIndex], ar: editValue };
    setLocalDeck({ ...localDeck, sentences: newSentences });
    setIsEditing(false);
  };

  const getSpanishText = (item) => {
    if (!item) return '';
    return item.es || item.translation || item.sentence || item.infinitive || '';
  };

  const getArabicText = (item) => {
    if (!item) return '';
    return item.ar || item.meaning || item.translations?.ar || (item.text && item.text !== item.es ? item.text : '') || '';
  };

  const spanishTextToPlay = getSpanishText(currentItem);
  const arabicText = getArabicText(currentItem);

  const title = localDeck?.title?.['ar-SA'] || 'بدون عنوان';
  const questionText = mode === 'ar-es' 
    ? (arabicText || spanishTextToPlay || 'لا يوجد نص')
    : (spanishTextToPlay || arabicText || 'Sin texto');

  const answerText = mode === 'ar-es' 
    ? spanishTextToPlay
    : arabicText;

  const handlePlaySound = () => {
    if (spanishTextToPlay) {
      playTTS(spanishTextToPlay, 'es-ES');
    }
  };

  const handleReveal = () => {
    setShowAnswer(prev => !prev);
  };

  const handleStopRecording = () => {
    cleanupRecording();
  };

  const handleStartRecording = async () => {
    if (isRecording) {
      handleStopRecording();
      return;
    }

    setTranscript('');
    setScore(null);
    setUserAudioUrl(null);
    setEvalResult(null);
    setIsRecording(true);
    let sessionTranscript = '';

    // 1. Microphone capture via Web MediaRecorder
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('الميكروفون غير متوفر');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setIsRecording(false);
        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(audioBlob);
          setUserAudioUrl(url);

          // Trigger AI Pronunciation Evaluation
          setIsEvaluating(true);
          try {
            const targetSpanish = spanishTextToPlay || questionText || '';
            const result = await evaluatePronunciation(audioBlob, targetSpanish, sessionTranscript);
            setEvalResult(result);
            if (result && result.score !== undefined) {
              setScore(result.score);
            }
          } catch (evalErr) {
            console.warn("AI Evaluation failed:", evalErr);
          } finally {
            setIsEvaluating(false);
          }
        }
        if (recordingStreamRef.current) {
          try {
            recordingStreamRef.current.getTracks().forEach(t => t.stop());
          } catch (e) {}
          recordingStreamRef.current = null;
        }
      };

      recorder.start();
    } catch (micErr) {
      console.warn("Microphone getUserMedia error:", micErr);
      setIsRecording(false);
      alert('تعذر فتح الميكروفون. يرجى التأكد من توصيل المايك وصلاحياته في النظام.');
      return;
    }

    // 2. Run STT recognition for text comparison if supported
    try {
      startSTT('es-ES', 
        (text, isFinal) => {
          setTranscript(text);
          sessionTranscript = text;
        },
        (err) => {
          console.warn("STT warning:", err);
        },
        () => {
          // onEnd
        }
      );
    } catch (e) {
      console.warn("STT init error:", e);
    }
  };

  if (sentences.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#f7f7f8', alignItems: 'center', justifyContent: 'center' }}>
        <h2>المجموعة فارغة الآن</h2>
        <button onClick={onBack} style={{ padding: '12px 24px', backgroundColor: '#58cc02', color: 'white', borderRadius: '12px', border: 'none', cursor: 'pointer', marginTop: '16px' }}>العودة</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 100px)', background: '#f7f7f8' }}>
      {/* Top Header */}
      <div style={{ backgroundColor: '#13241d', color: 'white', position: 'sticky', top: 0, zIndex: 10 }}>
        <div dir="rtl" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px' }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem', fontWeight: 'bold' }}>
            <ArrowRight size={28} />
            رجوع
          </button>
          <h2 style={{ margin: 0, fontSize: '1.5rem', flex: 1, textAlign: 'center' }}>{title}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Move to mix button 🔀 */}
            <button 
              onClick={handleMoveToMix}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#c084fc', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                padding: '8px', 
                backgroundColor: 'rgba(192, 132, 252, 0.2)', 
                borderRadius: '50%' 
              }}
              title="نقل إلى مجموعة mix وإزالة المكرر 🔀"
            >
              <FolderInput size={22} />
            </button>

            {/* Restore Hidden Cards Button 🔄 */}
            <button 
              onClick={() => {
                const count = unhideAllTemporarilyHidden();
                if (count > 0) {
                  alert(`تم استعادة ${count} كلمة مخفية للمراجعة! 🔄`);
                  window.location.reload();
                } else {
                  alert('لا توجد كلمات مخفية حالياً.');
                }
              }}
              style={{ background: 'none', border: 'none', color: '#0284c7', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '8px', backgroundColor: 'rgba(2, 132, 199, 0.2)', borderRadius: '50%' }}
              title="استعادة الكلمات المخفية لهذه المجموعة 🔄"
            >
              <RotateCcw size={22} />
            </button>

            {/* Temporarily Hide Card Button 💤 */}
            <button 
              onClick={handleHideTemporarily}
              style={{ background: 'none', border: 'none', color: '#0284c7', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '8px', backgroundColor: 'rgba(2, 132, 199, 0.2)', borderRadius: '50%' }}
              title="إخفاء الكلمة مؤقتاً (تم حفظها) 💤"
            >
              <EyeOff size={22} />
            </button>

            {/* Delete Card Button 🗑️ */}
            <button 
              onClick={handleDeleteCard}
              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '8px', backgroundColor: 'rgba(239, 68, 68, 0.2)', borderRadius: '50%' }}
              title="مسح هذه البطاقة نهائياً 🗑️"
            >
              <Trash2 size={22} />
            </button>
            <button 
              onClick={handleToggleMode}
              style={{ 
                cursor: 'pointer', 
                backgroundColor: 'rgba(255,255,255,0.2)', 
                border: '1px solid rgba(255,255,255,0.4)', 
                color: 'white',
                padding: '6px 14px',
                borderRadius: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.95rem',
                fontWeight: 'bold',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }}
            >
              <ArrowLeftRight size={18} />
              {mode === 'ar-es' ? 'عربي ➔ إسباني' : 'إسباني ➔ عربي'}
            </button>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#4cc0ea', direction: 'ltr' }}>
              {currentIndex + 1} / {total}
            </div>
          </div>
        </div>
        {/* Progress Bar under header */}
        <div style={{ width: '100%', backgroundColor: '#1a2f26', height: '4px' }}>
          <div style={{ width: `${progressPercent}%`, backgroundColor: '#4cc0ea', height: '100%', transition: 'width 0.3s' }} />
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', maxWidth: '600px', margin: '0 auto', width: '100%' }}>
        <div className="main-learning-card" dir={mode === 'ar-es' ? 'rtl' : 'ltr'} style={{ flex: '0 1 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
            {mode === 'ar-es' && isCustom && isEditing && !showAnswer ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                <textarea 
                  value={editValue} 
                  onChange={(e) => setEditValue(e.target.value)} 
                  style={{ width: '100%', padding: '12px', fontSize: '1.2rem', borderRadius: '12px', border: '2px solid #4cc0ea' }}
                  rows={3}
                />
                <button onClick={handleSaveEdit} style={{ padding: '8px 16px', backgroundColor: '#58cc02', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', alignSelf: 'flex-end', display: 'flex', gap: '8px' }}>
                  <Check size={20} /> حفظ
                </button>
              </div>
            ) : (
              <h1 
                className="arabic-text" 
                style={{ fontSize: mode === 'ar-es' ? '2.5rem' : '2.2rem', margin: 0, cursor: (mode === 'ar-es' && isCustom && !showAnswer) ? 'pointer' : 'default' }}
                onClick={() => {
                  if (mode === 'ar-es' && isCustom && !showAnswer) {
                    setEditValue(questionText);
                    setIsEditing(true);
                  }
                }}
              >
                {mode === 'es-ar' ? renderClickableSpanishText(questionText) : questionText}
                {mode === 'ar-es' && isCustom && !showAnswer && !isEditing && (
                  <Edit2 size={16} color="#9ca3af" style={{ marginLeft: '12px' }} />
                )}
              </h1>
            )}

            {mode === 'es-ar' && (
              <button onClick={handlePlaySound} style={{ background: 'none', border: 'none', color: '#1cb0f6', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <Volume2 size={32} />
              </button>
            )}
          </div>

          <AnimatePresence>
            {showAnswer ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ duration: 0.2 }}
                style={{ 
                  marginTop: '20px', 
                  padding: '18px 20px', 
                  backgroundColor: 'rgba(34, 197, 94, 0.08)', 
                  border: '2px solid #22c55e', 
                  borderRadius: '16px', 
                  textAlign: 'center',
                  boxShadow: '0 4px 14px rgba(34, 197, 94, 0.15)'
                }} 
                dir={mode === 'ar-es' ? 'ltr' : 'rtl'}
              >
                <div style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: 'bold', marginBottom: '8px' }}>
                  {mode === 'ar-es' ? '🇪🇸 الإجابة بالإسبانية:' : '🇸🇦 الترجمة بالعربية:'}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  {isCustom && isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                      <textarea 
                        value={editValue} 
                        onChange={(e) => setEditValue(e.target.value)} 
                        style={{ width: '100%', padding: '10px', fontSize: '1.2rem', borderRadius: '10px', border: '2px solid #4cc0ea' }}
                        rows={2}
                      />
                      <button onClick={handleSaveEdit} style={{ padding: '6px 14px', backgroundColor: '#58cc02', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', alignSelf: 'center', display: 'flex', gap: '6px' }}>
                        <Check size={18} /> حفظ
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 
                        style={{ color: '#15803d', fontSize: '1.8rem', margin: 0, fontWeight: 'bold', cursor: isCustom ? 'pointer' : 'default', display: 'flex', alignItems: 'center' }}
                        onClick={() => {
                          if (isCustom) {
                            setEditValue(answerText);
                            setIsEditing(true);
                          }
                        }}
                      >
                        {mode === 'ar-es' ? renderClickableSpanishText(answerText) : (answerText || '(لا توجد ترجمة مسجلة لهذه البطاقة)')}
                        {isCustom && !isEditing && (
                          <Edit2 size={16} color="#9ca3af" style={{ margin: '0 8px' }} />
                        )}
                      </h2>

                      {spanishTextToPlay && (
                        <button 
                          onClick={handlePlaySound} 
                          style={{ 
                            backgroundColor: '#e0f2fe', 
                            border: '1px solid #38bdf8', 
                            color: '#0284c7', 
                            cursor: 'pointer', 
                            borderRadius: '50%',
                            width: '40px',
                            height: '40px',
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            boxShadow: '0 2px 6px rgba(2, 132, 199, 0.2)'
                          }}
                          title="استمع للنطق الإسباني 🔊"
                        >
                          <Volume2 size={22} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            ) : (
              <div 
                style={{ 
                  marginTop: '16px', 
                  padding: '12px 16px', 
                  borderRadius: '12px', 
                  backgroundColor: 'rgba(0,0,0,0.02)', 
                  border: '1px dashed #d1d5db', 
                  textAlign: 'center', 
                  color: '#9ca3af', 
                  fontSize: '0.9rem' 
                }}
              >
                🔒 الإجابة مخفية - اضغط "كشف الإجابة" بالأسفل لرؤيتها
              </div>
            )}
          </AnimatePresence>

          {/* Buttons Row: Mic 🟢 + Sparkles ✨ */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '24px' }}>
            <button 
              className="mic-btn" 
              onClick={handleStartRecording}
              style={{ 
                backgroundColor: isRecording ? '#ef4444' : '#58cc02', 
                boxShadow: isRecording ? '0 4px 0 #b91c1c' : '0 4px 0 #58a700',
                margin: 0,
                cursor: 'pointer'
              }}
              title={isRecording ? "إيقاف التسجيل ⏹️" : "اضغط وتحدث بالإسبانية 🎙️"}
            >
              {isRecording ? (
                <motion.div animate={{ scale: [1, 1.25, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                  <Square size={30} />
                </motion.div>
              ) : (
                <Mic size={40} />
              )}
            </button>

            {/* Sparkles Button ✨ */}
            <button
              onClick={() => {
                setShowExampleBox(prev => !prev);
              }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#e0f2fe',
                border: '2px solid #38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284c7',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
                transition: 'all 0.2s ease'
              }}
              title="عرض الجمل التدريبية والأمثلة ✨"
            >
              <Sparkles size={32} color="#0284c7" />
            </button>
          </div>

          {isRecording && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ textAlign: 'center', marginTop: '12px', color: '#ef4444', fontWeight: 'bold', fontSize: '0.95rem' }}
            >
              🔴 جاري الاستماع وتسجيل صوتك... تحدث الآن بالإسبانية (اضغط للإنهاء)
            </motion.div>
          )}

          {/* Inline Training Example Box 🤖 */}
          {showExampleBox && (
            <div 
              style={{
                backgroundColor: '#fff5f5',
                border: '2px solid #ef4444',
                borderRadius: '16px',
                padding: '16px',
                marginTop: '20px',
                marginBottom: '16px',
                color: '#1f2937',
                textAlign: 'center',
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.15)'
              }}
              dir="rtl"
            >
              {isExamplesLoading && currentExamples.length === 0 ? (
                <div style={{ padding: '20px', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <RotateCw size={20} style={{ animation: 'spin 1s linear infinite' }} />
                  <span style={{ fontSize: '1rem', fontWeight: 'bold' }}>جاري جلب أمثلة حية من الإنترنت والذكاء الاصطناعي... 🌐✨</span>
                </div>
              ) : (
                <>
                  {/* Header inside Example Box */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#b91c1c', fontWeight: 'bold', fontSize: '1.05rem' }}>
                      <span>🤖 :جملة تدريبية ({exampleIndex + 1}/{currentExamples.length || 1})</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button
                        onClick={() => {
                          setExampleIndex((prev) => (prev + 1) % (currentExamples.length || 1));
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c', display: 'flex', alignItems: 'center' }}
                        title="تغيير المثال"
                      >
                        <RotateCw size={20} />
                      </button>

                      <button
                        onClick={() => {
                          const ex = currentExamples[exampleIndex];
                          if (ex && ex.es) {
                            playTTS(ex.es, 'es-ES');
                          }
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c', display: 'flex', alignItems: 'center' }}
                        title="استماع"
                      >
                        <Volume2 size={20} />
                      </button>
                    </div>
                  </div>

                  {/* Spanish Example Sentence */}
                  <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#111827', margin: '8px 0 6px 0', direction: 'ltr', textAlign: 'center' }}>
                    {renderClickableSpanishText(currentExamples[exampleIndex]?.es || '...')}
                  </div>

                  {/* Arabic Translation */}
                  <div style={{ fontSize: '1.1rem', color: '#4b5563', marginBottom: '16px', fontWeight: '600' }}>
                    {currentExamples[exampleIndex]?.ar || '...'}
                  </div>

                  {/* 2 Buttons: مثال آخر (Red) & العودة للكلمات (Light) */}
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                    <button
                      onClick={() => {
                        setExampleIndex((prev) => (prev + 1) % (currentExamples.length || 1));
                      }}
                      style={{
                        backgroundColor: '#dc2626',
                        color: 'white',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '8px 16px',
                        fontWeight: 'bold',
                        fontSize: '0.95rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 4px rgba(220, 38, 38, 0.3)'
                      }}
                    >
                      <RotateCcw size={16} />
                      مثال آخر
                    </button>

                    <button
                      onClick={() => setShowExampleBox(false)}
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#374151',
                        border: '1px solid #d1d5db',
                        borderRadius: '10px',
                        padding: '8px 16px',
                        fontWeight: 'bold',
                        fontSize: '0.95rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <CornerUpLeft size={16} />
                      العودة للكلمات
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Loading AI Evaluation ⏳ */}
          {isEvaluating && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{ 
                marginTop: '16px', 
                padding: '16px', 
                borderRadius: '16px', 
                backgroundColor: '#faf5ff', 
                border: '2px dashed #a855f7', 
                textAlign: 'center' 
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#9333ea', fontWeight: 'bold' }}>
                <RotateCw size={20} style={{ animation: 'spin 1s linear infinite' }} />
                <span>جاري تحليل وتقييم النطق بالذكاء الاصطناعي... 🤖✨</span>
              </div>
            </motion.div>
          )}

          {/* AI Pronunciation Evaluation Card 🤖 */}
          {userAudioUrl && !isEvaluating && (
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              style={{ 
                marginTop: '18px', 
                padding: '18px', 
                borderRadius: '16px', 
                backgroundColor: '#ffffff', 
                border: '2px solid #8b5cf6', 
                boxShadow: '0 4px 16px rgba(139, 92, 246, 0.2)',
                textAlign: 'center'
              }}
              dir="rtl"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7c3aed', fontWeight: 'bold', fontSize: '1.05rem' }}>
                  <Sparkles size={20} color="#7c3aed" />
                  <span>تقييم الذكاء الاصطناعي للنطق 🤖</span>
                </div>
                {evalResult?.isAiWhisper ? (
                  <span style={{ fontSize: '0.75rem', backgroundColor: '#f3e8ff', color: '#7e22ce', padding: '3px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                    Whisper AI ⚡
                  </span>
                ) : (
                  <span style={{ fontSize: '0.75rem', backgroundColor: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                    تحليل صوتي ذكي 🎙️
                  </span>
                )}
              </div>

              {evalResult && (
                <>
                  <div style={{ 
                    fontSize: '2.6rem', 
                    fontWeight: '900', 
                    color: evalResult.score >= 85 ? '#16a34a' : evalResult.score >= 70 ? '#ca8a04' : '#dc2626',
                    lineHeight: 1,
                    margin: '6px 0'
                  }}>
                    {evalResult.score}%
                  </div>

                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
                    {evalResult.grade}
                  </div>

                  {evalResult.transcribedText && (
                    <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '8px', backgroundColor: '#f8fafc', padding: '6px 14px', borderRadius: '8px', display: 'inline-block', direction: 'ltr' }}>
                      "{evalResult.transcribedText}"
                    </div>
                  )}

                  <p style={{ fontSize: '0.95rem', color: '#1e293b', margin: '6px 0 14px 0', lineHeight: 1.5, fontWeight: '500' }}>
                    {evalResult.feedback}
                  </p>
                </>
              )}

              {/* Audio controls row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                <audio src={userAudioUrl} controls style={{ height: '34px', maxWidth: '210px' }} />
                {spanishTextToPlay && (
                  <button 
                    onClick={handlePlaySound}
                    style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #38bdf8', backgroundColor: '#e0f2fe', color: '#0284c7', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                    title="استمع للنطق الإسباني الأصلي"
                  >
                    <Volume2 size={16} /> الأصل 🔊
                  </button>
                )}
                <button 
                  onClick={handleStartRecording}
                  style={{ padding: '8px 12px', borderRadius: '10px', border: 'none', backgroundColor: '#58cc02', color: 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                  title="إعادة تسجيل صوتك وتجربة النطق مرة أخرى"
                >
                  <RotateCcw size={16} /> أعد النطق 🎙️
                </button>
              </div>
            </motion.div>
          )}

          <button 
            className="reveal-btn" 
            onClick={handleReveal}
            style={{
              backgroundColor: showAnswer ? '#64748b' : '#1cb0f6',
              boxShadow: showAnswer ? '0 4px 0 #475569' : '0 4px 0 #1899d6',
              transition: 'all 0.2s ease',
              marginTop: '16px'
            }}
          >
            {showAnswer ? (
              <>
                <EyeOff size={24} />
                إخفاء الإجابة
              </>
            ) : (
              <>
                <Eye size={24} />
                كشف الإجابة
              </>
            )}
          </button>

          {showAnswer && (
            <div style={{ marginTop: '12px', textAlign: 'center' }}>
              <button
                onClick={handleHideTemporarily}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6b7280',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <EyeOff size={16} />
                حفظت الكلمة (إخفاؤها مؤقتاً من المراجعة) 💤
              </button>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px', paddingBottom: '24px' }}>
          <button 
            onClick={handlePrev} 
            disabled={currentIndex === 0}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', 
              padding: '12px 24px', backgroundColor: 'transparent', 
              color: currentIndex === 0 ? '#d1d5db' : '#4b5563', 
              border: `2px solid ${currentIndex === 0 ? '#e5e7eb' : '#d1d5db'}`, 
              borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', 
              cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s'
            }}
          >
            <ChevronRight size={24} />
            السابق
          </button>
          
          <button 
            onClick={handleNext}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', 
              padding: '12px 24px', backgroundColor: '#1cb0f6', 
              color: 'white', border: 'none', 
              borderRadius: '12px', fontSize: '1.1rem', fontWeight: 'bold', 
              cursor: 'pointer', boxShadow: '0 4px 0 #1899d6',
              transition: 'all 0.2s'
            }}
          >
            {currentIndex < total - 1 ? 'التالي' : 'إنهاء'}
            <ChevronLeft size={24} />
          </button>
        </div>
      </div>

      <WordTranslationModal
        isOpen={showWordModal}
        word={selectedWord}
        translation={selectedWordTranslation}
        isLoading={isWordTranslating}
        deckTitle={localDeck?.title}
        onClose={() => setShowWordModal(false)}
        onPlayNormal={() => playTTS(selectedWord, 'es-ES', null, 0.9)}
        onPlaySlow={() => playTTS(selectedWord, 'es-ES', null, 0.5)}
        onSaveWord={handleSaveWordForReview}
      />
    </div>
  );
};
