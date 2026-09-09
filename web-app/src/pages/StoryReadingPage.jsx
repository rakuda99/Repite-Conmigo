import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  ArrowRight, 
  Play, 
  Pause, 
  RotateCcw, 
  Square, 
  Eye, 
  EyeOff, 
  SkipForward,
  Trash2
} from 'lucide-react';
import { playTTS, playSentenceWithKaraoke, stopTTS } from '../logic/speech';
import verbsData from '../verbs.json';
import { WordTranslationModal } from '../components/WordTranslationModal';
import { saveWordToDeck, saveWordToCustomWords } from '../logic/storage';
import { translateSpanishWord, cleanSpanishWord } from '../logic/wordTranslator';

const ComprehensiveGlossMap = {
  // Pronouns & Articles
  "yo": "أنا", "tú": "أنت", "él": "هو", "ella": "هي", "usted": "حضرتك",
  "nosotros": "نحن", "nosotras": "نحن", "ellos": "هم", "ellas": "هن", "ustedes": "أنتم",
  "me": "لي / إياي", "te": "لك", "se": "نفسه / له", "nos": "لنا / إيانا", "le": "له / لها", "les": "لهم",
  "mi": "لي", "mis": "لي", "tu": "لك", "tus": "لك", "su": "له / لها / لك", "sus": "لهم / لكم",
  "nuestro": "لنا", "nuestra": "لنا", "nuestros": "لنا", "nuestras": "لنا",
  "el": "الـ", "la": "الـ", "los": "الـ", "las": "الـ", "un": "ـ", "una": "ـ", "unos": "بعض", "unas": "بعض",
  "del": "من الـ", "al": "إلى الـ", "lo": "الـ / ما",
  
  // Prepositions & Conjunctions & Adverbs
  "de": "من", "en": "في", "a": "إلى / عند", "por": "لأجل / عن طريق", "para": "لأجل / لـ", "con": "مع", "sin": "بدون",
  "sobre": "عن / فوق", "entre": "بين", "hacia": "نحو", "hasta": "حتى", "desde": "منذ",
  "y": "و", "e": "و", "o": "أو", "u": "أو", "pero": "لكن", "aunque": "رغم أن", "porque": "لأن", "como": "مثل / كما / آكل",
  "cuando": "عندما", "donde": "حيث / أين", "que": "الذي / أن", "qué": "ماذا", "quien": "من", "quién": "من",
  "si": "إذا / لو", "sí": "نعم", "no": "لا", "ni": "ولا", "también": "أيضاً", "tampoco": "ولا أيضاً",
  "aquí": "هنا", "allí": "هناك", "ahí": "هناك", "ahora": "الآن", "después": "بعد", "luego": "ثم", "antes": "قبل",
  "siempre": "دائماً", "nunca": "أبداً", "jamás": "أبداً", "a veces": "أحياناً", "cada": "كل", "todo": "كل",
  "toda": "كل", "todos": "جميع", "todas": "جميع", "mucho": "كثيراً", "mucha": "كثير", "muchos": "كثير",
  "muchas": "كثير", "poco": "قليل", "pocos": "قليل", "muy": "جداً", "tan": "جداً", "más": "أكثر",
  "menos": "أقل", "bien": "جيداً", "mal": "سيئاً", "hoy": "اليوم", "ayer": "أمس", "mañana": "غداً / صباح",
  "tarde": "عصر / متأخر", "noche": "الليل", "noches": "ليالٍ", "temprano": "مبكراً",
  
  // Demonstratives
  "este": "هذا", "esta": "هذه", "estos": "هؤلاء", "estas": "هؤلاء", "ese": "ذلك", "esa": "تلك", "esos": "أولئك",
  "aquel": "ذلك", "aquella": "تلك", "esto": "هذا", "eso": "ذلك",
  
  // Common Nouns (Restaurant, Food, Daily)
  "nombre": "اسم", "país": "البلد", "países": "بلدان", "ciudad": "مدينة", "casa": "منزل", "hogar": "بيت",
  "familia": "عائلة", "esposo": "زوج", "esposa": "زوجة", "hijo": "ابن", "hija": "ابنة", "padre": "أب", "madre": "أم",
  "amigo": "صديق", "amiga": "صديقة", "amigos": "أصدقاء", "persona": "شخص", "personas": "أشخاص", "gente": "ناس",
  "tiempo": "وقت", "día": "يوم", "días": "أيام", "año": "سنة", "años": "سنوات", "mes": "شهر", "hora": "ساعة",
  "trabajo": "عمل", "vida": "حياة", "mundo": "عالم", "lugar": "مكان", "cosa": "شيء", "cosas": "أشياء",
  "playa": "الشاطئ", "mar": "البحر", "arena": "الرمال", "sol": "شمس", "luna": "قمر", "cielo": "سماء",
  "agua": "ماء", "comida": "طعام", "pan": "خبز", "panadería": "مخبز", "medianoche": "منتصف الليل",
  "helado": "آيس كريم", "café": "قهوة", "té": "شاي", "leche": "حليب", "galletas": "بسكويت",
  "animal": "حيوان", "animales": "حيوانات", "mascota": "حيوان أليف", "perro": "كلب", "gato": "قط",
  "paisaje": "منظر", "calle": "شارع", "camino": "طريق", "puerta": "باب", "ventana": "نافذة",
  "sueño": "حلم", "sueños": "أحلام", "ojos": "عيون", "manos": "أيدي", "corazón": "قلب", "cabeza": "رأس",
  "pastel": "كعكة", "oscuridad": "الظلام", "estrellas": "النجوم", "niña": "فتاة", "niño": "ولد", "sabor": "طعم",
  "restaurante": "مطعم", "mesa": "طاولة", "vaso": "كوب", "copa": "كأس", "plato": "طبق",
  "sándwich": "ساندويتش", "bocadillo": "ساندويتش", "carne": "لحم", "pollo": "دجاج", "pescado": "سمك",
  "tomate": "طماطم", "ensalada": "سلطة", "fruta": "فاكهة", "queso": "جبن", "arroz": "أرز",
  "cuenta": "حساب", "almuerzo": "الغداء", "cena": "العشاء", "desayuno": "الإفطار",
  "favor": "معروف / فضل", "señor": "سيدي", "señora": "سيدتي", "nada": "لا شيء / الرحب",
  
  // Adjectives
  "grande": "كبير", "grandes": "كبار", "pequeño": "صغير", "pequeña": "صغيرة", "pequeños": "صغار",
  "bueno": "جيد", "buena": "جيدة", "buenos": "طيبون", "buenas": "طيبات", "malo": "سيء",
  "hermoso": "جميل", "hermosa": "جميلة", "hermosos": "رائع", "bonito": "جميل", "bonita": "جميلة",
  "perfecto": "مثالي", "perfecta": "مثالية", "nuevo": "جديد", "nueva": "جديدة", "viejo": "قديم",
  "feliz": "سعيد", "felices": "سعيدة", "triste": "حزين", "rápido": "سريع", "lento": "بطيء",
  "calor": "حر", "frío": "برد", "fácil": "سهل", "difícil": "صعب", "importante": "مهم",
  "despierto": "مستيقظ", "despierta": "مستيقظة", "despiertos": "مستيقظون", "despiertas": "مستيقظات",
  "brillaba": "تتوهج", "regaló": "أهداها", "vainilla": "الفانيليا",
  "limpio": "نظيف", "limpia": "نظيفة", "limpios": "نظيفون", "limpias": "نظيفات",
  "fresco": "طازج", "fresca": "طازجة", "frescos": "طازجة", "frescas": "طازجة",
  "español": "إسباني", "española": "إسبانية", "españoles": "إسبان",
  
  // Verbs & Conjugations
  "hay": "يوجد", "es": "هو", "son": "هم", "soy": "أنا", "eres": "أنت", "somos": "نحن",
  "era": "كان", "eran": "كانوا", "fue": "كان / ذهب", "fueron": "كانوا / ذهبوا",
  "está": "موجود", "están": "موجودون", "estoy": "أنا أكون", "estaba": "كان", "estamos": "نحن نكون",
  "tiene": "لديه", "tienen": "لديهم", "tengo": "عندي", "tenía": "كان لديه", "tenemos": "لدينا",
  "hace": "يصنع", "hacen": "يصنعون", "hago": "أصنع", "hacía": "كان يصنع", "hizo": "صنع",
  "va": "يذهب", "van": "يذهبون", "voy": "أذهب", "iba": "كان يذهب", "vamos": "نذهب",
  "gusta": "يعجبه", "gustan": "تعجبه", "gustaba": "كان يعجبني",
  "vive": "يعيش", "viven": "يعيشون", "vivo": "أعيش", "vivía": "كان يعيش",
  "espera": "تنتظر", "esperan": "ينتظرون", "espero": "أنتظر", "esperaba": "كانت تنتظر",
  "sabe": "يعرف", "saben": "يعرفون", "sé": "أعرف", "sabía": "كانت بطعم",
  "quiere": "يريد", "queremos": "نريد", "quiero": "أريد", "quieren": "يريدون",
  "puede": "يستطيع", "pueden": "يستطيعون", "puedo": "أستطيع", "podemos": "نستطيع",
  "dice": "يقول", "dicen": "يقولون", "digo": "أقول", "dijo": "قال",
  "ve": "يرى", "ven": "يرون", "veo": "أرى", "veía": "كان يرى", "vio": "رأته",
  "comer": "الأكل / نأكل", "come": "يأكل", "comen": "يأكلون", "comió": "أكل", "comemos": "نأكل",
  "beber": "الشرب", "bebe": "يشرب", "beben": "يشربون", "bebo": "أشرب",
  "pedir": "الطلب", "pido": "أطلب", "pide": "يطلب", "piden": "يطلبون", "pedimos": "نطلب",
  "preferir": "التفضيل", "prefiero": "أفضل", "prefiere": "تفضل / يفضل", "prefieren": "يفضلون", "preferimos": "نفضل",
  "disfrutar": "الاستمتاع", "disfruta": "يستمتع", "disfrute": "استمتع", "disfruten": "استمتعوا", "disfruto": "أستمتع",
  "vende": "يبيع", "venden": "يبيعون", "abre": "يفتح", "abren": "يفتحون", "abrió": "فتح",
  "solo": "فقط", "sólo": "فقط"
};

function cleanArabicGloss(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  if (s.includes('كما في') || s.includes('(') || s.includes(')')) {
    s = s.replace(/\(.*?\)/g, '').replace(/.*?-/g, '').trim();
  }
  s = s.replace(/🔴/g, '').trim();
  const parts = s.split(/[،,]/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 0) s = parts[0];
  const slashParts = s.split('/').map(p => p.trim()).filter(Boolean);
  if (slashParts.length > 0) s = slashParts[0];
  return s.trim();
}

function getWordTranslation(rawWord, sentenceText, sentenceAr, dynamicDict = {}) {
  const clean = rawWord.toLowerCase().replace(/[.,?!¿¡;:()"']/g, '').trim();
  if (!clean) return '';
  if (!isNaN(clean)) return clean;

  if (dynamicDict[clean]) {
    return cleanArabicGloss(dynamicDict[clean]);
  }

  if (ComprehensiveGlossMap[clean]) {
    return cleanArabicGloss(ComprehensiveGlossMap[clean]);
  }

  // Plural/singular fallback
  if (clean.endsWith('es') && clean.length > 3) {
    const base = clean.slice(0, -2);
    if (dynamicDict[base]) return cleanArabicGloss(dynamicDict[base]);
    if (ComprehensiveGlossMap[base]) return cleanArabicGloss(ComprehensiveGlossMap[base]);
  } else if (clean.endsWith('s') && clean.length > 3) {
    const base = clean.slice(0, -1);
    if (dynamicDict[base]) return cleanArabicGloss(dynamicDict[base]);
    if (ComprehensiveGlossMap[base]) return cleanArabicGloss(ComprehensiveGlossMap[base]);
  } else if (clean.endsWith('a') && clean.length > 3) {
    const base = clean.slice(0, -1) + 'o';
    if (dynamicDict[base]) return cleanArabicGloss(dynamicDict[base]);
    if (ComprehensiveGlossMap[base]) return cleanArabicGloss(ComprehensiveGlossMap[base]);
  }

  return '';
}

export const StoryReadingPage = ({ story, onBack, onDeleteDeck }) => {
  const sentences = story?.sentences || [];
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(0);
  const [activeKaraokeWordIndex, setActiveKaraokeWordIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(1.0);
  const [showWordGloss, setShowWordGloss] = useState(true);
  
  // 3 Modes: CONTINUOUS (♾️ قراءة مستمرة), PAUSE_AFTER_EACH (⏸️ وقوف بعد كل جملة), LOOP_CURRENT (🔂 تكرار الجملة)
  const [playMode, setPlayMode] = useState('CONTINUOUS');
  
  const isPlayingRef = useRef(false);
  const playModeRef = useRef('CONTINUOUS');
  const activeIndexRef = useRef(0);
  const currentSpeedRef = useRef(1.0);
  const cancelPlaybackRef = useRef(null);
  
  const sentenceRefs = useRef([]);

  // Word translation & saving modal states
  const [selectedWord, setSelectedWord] = useState(null);
  const [selectedWordTranslation, setSelectedWordTranslation] = useState('');
  const [isWordTranslating, setIsWordTranslating] = useState(false);
  const [showWordModal, setShowWordModal] = useState(false);

  const handleWordClick = async (rawWord, directTrans = '') => {
    stopAllPlayback();
    const clean = cleanSpanishWord(rawWord);
    if (!clean) return;

    setSelectedWord(clean);
    setSelectedWordTranslation(directTrans || '');
    setIsWordTranslating(!directTrans);
    setShowWordModal(true);

    playTTS(clean, 'es-ES', null, 0.9);

    if (!directTrans) {
      try {
        const trans = await translateSpanishWord(clean);
        setSelectedWordTranslation(trans);
      } catch (e) {
        setSelectedWordTranslation('ترجمة غير متوفرة');
      } finally {
        setIsWordTranslating(false);
      }
    }
  };

  const handleSaveWordForReview = () => {
    if (!selectedWord) return;
    saveWordToCustomWords(selectedWord, selectedWordTranslation);
    setShowWordModal(false);
    alert(`تم حفظ الكلمة "${selectedWord}" في (مجموعة الكلمات) بنجاح ⭐`);
  };

  // Build full vocabulary dictionary including verbs.json
  const fullDict = useMemo(() => {
    const dict = { ...ComprehensiveGlossMap };
    if (Array.isArray(verbsData)) {
      verbsData.forEach(v => {
        if (v.infinitive) dict[v.infinitive.toLowerCase()] = cleanArabicGloss(v.meaning);
        if (v.present) dict[v.present.toLowerCase()] = cleanArabicGloss(v.present_meaning || v.meaning);
        if (v.past) dict[v.past.toLowerCase()] = cleanArabicGloss(v.past_meaning || v.meaning);
        if (v.future) dict[v.future.toLowerCase()] = cleanArabicGloss(v.future_meaning || v.meaning);
      });
    }
    return dict;
  }, []);

  useEffect(() => {
    playModeRef.current = playMode;
  }, [playMode]);

  useEffect(() => {
    activeIndexRef.current = activeSentenceIndex;
  }, [activeSentenceIndex]);

  useEffect(() => {
    currentSpeedRef.current = currentSpeed;
  }, [currentSpeed]);

  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
  }, []);

  const stopAllPlayback = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    setActiveKaraokeWordIndex(-1);
    if (cancelPlaybackRef.current) {
      cancelPlaybackRef.current();
      cancelPlaybackRef.current = null;
    }
    stopTTS();
  };

  const startPlaybackFrom = async (startIdx) => {
    stopAllPlayback();
    isPlayingRef.current = true;
    setIsPlaying(true);
    let currentIdx = startIdx;

    while (isPlayingRef.current && currentIdx < sentences.length) {
      setActiveSentenceIndex(currentIdx);
      activeIndexRef.current = currentIdx;

      // Scroll smoothly into view
      if (sentenceRefs.current[currentIdx]) {
        sentenceRefs.current[currentIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      const sentence = sentences[currentIdx];
      const esText = sentence.es || sentence.text || sentence.translation || '';

      // Play full sentence naturally with high quality audio and real-time word boundary karaoke
      await new Promise((resolve) => {
        const cancelFn = playSentenceWithKaraoke(
          esText,
          'es-ES',
          currentSpeedRef.current,
          (wIdx) => {
            if (isPlayingRef.current) {
              setActiveKaraokeWordIndex(wIdx);
            }
          },
          () => {
            resolve();
          }
        );
        cancelPlaybackRef.current = cancelFn;
      });

      setActiveKaraokeWordIndex(-1);
      if (!isPlayingRef.current) break;

      const mode = playModeRef.current;
      if (mode === 'LOOP_CURRENT') {
        await new Promise(r => setTimeout(r, 450 / currentSpeedRef.current));
        continue;
      } else if (mode === 'PAUSE_AFTER_EACH') {
        isPlayingRef.current = false;
        setIsPlaying(false);
        break;
      } else {
        // CONTINUOUS
        if (currentIdx < sentences.length - 1) {
          await new Promise(r => setTimeout(r, 400 / currentSpeedRef.current));
          currentIdx++;
        } else {
          isPlayingRef.current = false;
          setIsPlaying(false);
          break;
        }
      }
    }

    setActiveKaraokeWordIndex(-1);
    setIsPlaying(false);
    isPlayingRef.current = false;
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopAllPlayback();
    } else {
      startPlaybackFrom(activeSentenceIndex);
    }
  };

  const handleReplaySentence = () => {
    startPlaybackFrom(activeSentenceIndex);
  };

  const handleCycleMode = () => {
    setPlayMode((prev) => {
      if (prev === 'CONTINUOUS') return 'PAUSE_AFTER_EACH';
      if (prev === 'PAUSE_AFTER_EACH') return 'LOOP_CURRENT';
      return 'CONTINUOUS';
    });
  };

  const storyTitle = story?.title?.['ar-SA'] || story?.title?.['en-US'] || story?.name || 'The Midnight Bakery';

  const modeBadge = {
    CONTINUOUS: { label: '♾️ قراءة مستمرة', bg: '#dcfce7', text: '#15803d' },
    PAUSE_AFTER_EACH: { label: '⏸️ وقوف بعد كل جملة', bg: '#fef3c7', text: '#b45309' },
    LOOP_CURRENT: { label: '🔂 تكرار الجملة', bg: '#dbeafe', text: '#1d4ed8' }
  }[playMode];

  return (
    <div style={{ 
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 1000,
      backgroundColor: '#fafbfd', 
      color: '#1e293b', 
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Top Header Bar */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        padding: '10px 16px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        {/* Top Row: Back, Title, Delete, Eye Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <button 
            onClick={() => { stopAllPlayback(); onBack(); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#374151', display: 'flex', alignItems: 'center', padding: '4px' }}
          >
            <ArrowRight size={26} />
          </button>

          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 'bold', color: '#1e293b', textAlign: 'center', flex: 1, padding: '0 8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {storyTitle}
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onDeleteDeck && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`هل أنت متأكد من حذف «${storyTitle}» نهائياً؟`)) {
                    stopAllPlayback();
                    onDeleteDeck(story);
                  }
                }}
                style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', color: '#ef4444', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}
                title="حذف هذه المجموعة / القصة نهائياً"
              >
                <Trash2 size={16} />
                حذف
              </button>
            )}

            <button
              onClick={() => setShowWordGloss(!showWordGloss)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: showWordGloss ? '#58cc02' : '#9ca3af', padding: '4px' }}
              title="تبديل إظهار الترجمة"
            >
              {showWordGloss ? <Eye size={26} /> : <EyeOff size={26} />}
            </button>
          </div>
        </div>

        {/* Second Row: Mode Pill & Translation Status */}
        <div dir="rtl" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={handleCycleMode}
            style={{
              backgroundColor: modeBadge.bg,
              color: modeBadge.text,
              border: `1px solid ${modeBadge.text}40`,
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '0.85rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            الوضع: {modeBadge.label} 🔄
          </button>

          <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: showWordGloss ? '#dc2626' : '#9ca3af' }}>
            {showWordGloss ? 'الترجمة: مفعلة 🔴' : 'الترجمة: مخفية ⚪'}
          </span>
        </div>
      </div>

      {/* Story Sentence Cards List */}
      <div style={{ maxWidth: '680px', width: '100%', margin: '0 auto', padding: '16px 12px 140px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {sentences.map((sentence, sIdx) => {
          const isSentenceActive = sIdx === activeSentenceIndex;
          const esText = sentence.es || sentence.text || sentence.translation || '';
          const arText = sentence.ar || sentence.translation || sentence.text || '';
          const words = esText.split(' ').filter(Boolean);

          return (
            <div
              key={sIdx}
              ref={el => sentenceRefs.current[sIdx] = el}
              onClick={() => startPlaybackFrom(sIdx)}
              style={{
                backgroundColor: isSentenceActive ? '#f0fdf4' : '#ffffff',
                border: `2px solid ${isSentenceActive ? '#58cc02' : '#e2e8f0'}`,
                borderRadius: '14px',
                padding: '10px 14px',
                boxShadow: isSentenceActive ? '0 4px 14px rgba(88,204,2,0.18)' : '0 1px 3px rgba(0,0,0,0.03)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {/* Spanish & Red Arabic Interlinear Words Flow */}
              <div dir="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 4px', alignItems: 'flex-start' }}>
                {words.map((rawWord, wIdx) => {
                  const isWordHighlighted = isSentenceActive && activeKaraokeWordIndex === wIdx;
                  const wordTrans = getWordTranslation(rawWord, esText, arText, fullDict);

                  return (
                    <div
                      key={wIdx}
                      onClick={(e) => {
                        e.stopPropagation();
                        stopAllPlayback();
                        setActiveSentenceIndex(sIdx);
                        setActiveKaraokeWordIndex(wIdx);
                        handleWordClick(rawWord, wordTrans);
                      }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1px 3px',
                        borderRadius: '4px',
                        backgroundColor: isWordHighlighted ? '#fef08a' : 'transparent',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease'
                      }}
                    >
                      {/* Spanish Word on Top */}
                      <span style={{
                        fontSize: '16px',
                        fontWeight: 'bold',
                        color: isWordHighlighted ? '#1e3a8a' : '#0f172a',
                        lineHeight: '1.2'
                      }}>
                        {rawWord}
                      </span>

                      {/* Red Arabic Translation Below */}
                      {showWordGloss && wordTrans && (
                        <span dir="rtl" style={{
                          fontSize: '11px',
                          fontWeight: 'bold',
                          color: '#dc2626',
                          lineHeight: '1.2',
                          marginTop: '1px'
                        }}>
                          {wordTrans}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Player Bar (Above All Content, High Z-Index) */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#ffffff',
        borderTop: '1px solid #e5e7eb',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.12)',
        padding: '12px 20px 16px',
        zIndex: 1100
      }}>
        <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-around' }}>
          {/* 1. Speed Button */}
          <button
            onClick={() => {
              const nextSpeed = currentSpeed === 1.0 ? 0.65 : currentSpeed === 0.65 ? 1.3 : 1.0;
              setCurrentSpeed(nextSpeed);
              if (isPlaying) startPlaybackFrom(activeSentenceIndex);
            }}
            style={{
              backgroundColor: '#f1f5f9',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 12px',
              fontSize: '0.85rem',
              fontWeight: 'bold',
              color: '#334155',
              cursor: 'pointer'
            }}
          >
            {currentSpeed === 0.65 ? '🐌 0.6x' : currentSpeed === 1.3 ? '⚡ 1.3x' : '🚶 1.0x'}
          </button>

          {/* 2. Repeat Paragraph Button */}
          <button
            onClick={handleReplaySentence}
            style={{
              backgroundColor: '#fef3c7',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.9rem',
              fontWeight: 'bold',
              color: '#b45309',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RotateCcw size={17} color="#b45309" />
            كرر المقطع
          </button>

          {/* 3. Stop Audio Button */}
          <button
            onClick={stopAllPlayback}
            style={{
              backgroundColor: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              padding: '8px 12px',
              cursor: 'pointer',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem',
              fontWeight: 'bold'
            }}
            title="إيقاف قراءة الصوت"
          >
            <Square size={16} fill="#475569" color="#475569" />
            <span>إيقاف الصوت</span>
          </button>

          {/* 4. Main Play/Pause Button (Click to start reading!) */}
          <button
            onClick={handleTogglePlay}
            style={{
              backgroundColor: '#58cc02',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '54px',
              height: '54px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 0 #46a302',
              transition: 'transform 0.1s'
            }}
            title="تشغيل / إيقاف مؤقت"
          >
            {isPlaying ? <Pause size={28} fill="white" /> : <Play size={28} fill="white" style={{ marginLeft: '3px' }} />}
          </button>

          {/* 5. Next Sentence Button */}
          <button
            onClick={() => {
              if (activeSentenceIndex < sentences.length - 1) {
                startPlaybackFrom(activeSentenceIndex + 1);
              }
            }}
            disabled={activeSentenceIndex >= sentences.length - 1}
            style={{
              background: 'none',
              border: 'none',
              cursor: activeSentenceIndex < sentences.length - 1 ? 'pointer' : 'default',
              color: activeSentenceIndex < sentences.length - 1 ? '#1cb0f6' : '#cbd5e1',
              padding: '6px'
            }}
            title="التالي"
          >
            <SkipForward size={28} />
          </button>
        </div>
      </div>

      <WordTranslationModal
        isOpen={showWordModal}
        word={selectedWord}
        translation={selectedWordTranslation}
        isLoading={isWordTranslating}
        deckTitle={story?.title}
        onClose={() => setShowWordModal(false)}
        onPlayNormal={() => playTTS(selectedWord, 'es-ES', null, 0.9)}
        onPlaySlow={() => playTTS(selectedWord, 'es-ES', null, 0.5)}
        onSaveWord={handleSaveWordForReview}
      />
    </div>
  );
};

