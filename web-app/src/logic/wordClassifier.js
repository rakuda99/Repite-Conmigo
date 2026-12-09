const nounMarkers = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'del', 'al']);

const spanishNumberWords = new Set([
  'cero', 'uno', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
  'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa', 'cien', 'ciento', 'mil'
]);

const spanishCommonVerbs = new Set([
  'soy', 'eres', 'es', 'somos', 'son', 'era', 'eran',
  'estoy', 'estás', 'está', 'estamos', 'están', 'estaba',
  'tengo', 'tienes', 'tiene', 'tenemos', 'tienen', 'tenía',
  'voy', 'vas', 'va', 'vamos', 'van', 'fue',
  'hago', 'haces', 'hace', 'hacemos', 'hacen',
  'quiero', 'quieres', 'quiere', 'queremos', 'quieren',
  'puedo', 'puedes', 'puede', 'podemos', 'pueden',
  'gusta', 'gustan', 'hay', 'sé', 'sabe', 'veo', 've', 'dice', 'digo'
]);

export const storyTitles = new Set([
  'the lost penguin', 'البطريق التائه',
  'the magic chef', 'الطباخ السحري',
  'the cat who barked', 'القط الذي ينبح',
  'the flying bicycle', 'الدراجة الطائرة',
  'the boy who stopped time', 'الفتي الذي أوقف الزمن',
  'the library of whispers', 'مكتبة الهمسات',
  'the robot gardener', 'البستاني الآلي',
  'the village of clouds', 'قرية الغيوم',
  'the detective dog', 'الكلب المحقق',
  'the midnight bakery', 'مخبز منتصف الليل',
  'the singing shoes', 'الأحذية المغنية',
  'the island of lost socks', 'جزيرة الجوارب المفقودة',
  'the clockmaker\'s secret', 'سر صانع الساعات',
  'the dragon who loved tea', 'التنين الذي أحب الشاي',
  'the invisible painter', 'الرسام غير المرئي',
  'the tree with golden leaves', 'الشجرة ذات الأوراق الذهبية',
  'the astronaut ant', 'النملة رائدة الفضاء',
  'the underwater city', 'المدينة تحت الماء',
  'the boy who talked to clouds', 'الفتي الذي تحدث مع الغيوم',
  'the library of dreams', 'مكتبة الأحلام'
]);

export function isStoryCategory(category = '') {
  const cat = typeof category === 'string' 
    ? category 
    : (category?.['ar-SA'] || category?.['en-US'] || '');
  if (!cat) return false;
  const lower = cat.toLowerCase().trim();
  if (storyTitles.has(lower)) return true;
  if (/\b(story|stories|passage|passages|tale|tales)\b/i.test(lower)) return true;
  if (lower.includes('قصة') || lower.includes('قصص')) return true;
  return false;
}

export function determineContentType(text, category = '') {
  const trimmedText = (text || '').trim();
  if (!trimmedText) return 'word';

  // Clean text: strip emojis, punctuation, brackets, quotes
  // Clean the text completely of punctuation before applying length checks
  const cleanText = trimmedText.replace(/[🔴🟢⚪⚫!¡?¿.,;:"'()[\]{}«»]/gu, ' ').trim();
  const words = cleanText.split(/\s+/).filter(Boolean);

  // Single word: ALWAYS a word (e.g. 'Hola', 'adiós', 'gracias', 'casa')
  if (words.length <= 1) {
    return 'word';
  }

  const cat = typeof category === 'string' 
    ? category 
    : (category?.['ar-SA'] || category?.['en-US'] || '');

  // 1. Stories / Passages
  if (isStoryCategory(cat)) {
    return 'passage';
  }

  // Long text or multiple sentence terminators -> passage
  if (words.length > 25 || (trimmedText.match(/[.?!]/g) || []).length >= 3) {
    return 'passage';
  }

  // Question marks always indicate a sentence / question
  if (trimmedText.includes('?') || trimmedText.includes('¿')) {
    return 'sentence';
  }

  // Exclamation with 2+ words is a sentence / phrase
  if ((trimmedText.includes('!') || trimmedText.includes('¡')) && words.length >= 2) {
    return 'sentence';
  }

  // Period with 2+ words is a sentence
  if (trimmedText.includes('.') && words.length >= 2) {
    return 'sentence';
  }

  // Numbers: 'Treinta y uno', etc.
  const isNumberCategory = cat.toLowerCase().includes('number') || cat.includes('أرقام') || cat.includes('ارقام');
  if (isNumberCategory && words.length <= 4) {
    return 'word';
  }
  if (
    words.length === 3 && 
    words[1].toLowerCase() === 'y' && 
    spanishNumberWords.has(words[0].toLowerCase()) && 
    spanishNumberWords.has(words[2].toLowerCase())
  ) {
    return 'word';
  }

  const firstWord = words[0].toLowerCase();

  // 2 words:
  // Starts with article / noun marker (e.g. 'el trabajo', 'la casa', 'un libro') -> WORD
  // Does NOT start with article (e.g. 'por favor', 'buenos días', 'yo como', 'de nada') -> SENTENCE/PHRASE
  if (words.length === 2) {
    return nounMarkers.has(firstWord) ? 'word' : 'sentence';
  }

  // 3 words:
  // Compound noun starting with article and containing NO verbs -> WORD (e.g. 'el correo electrónico')
  // Otherwise -> SENTENCE (e.g. 'por mi trabajo', 'en la mañana', 'yo tengo hambre')
  if (words.length === 3 && nounMarkers.has(firstWord)) {
    if (words.some(w => spanishCommonVerbs.has(w.toLowerCase()))) {
      return 'sentence';
    }
    return 'word';
  }

  // 3 or more words -> SENTENCE
  return 'sentence';
}

export function isWord(item, category = '') {
  if (!item) return false;
  /* an explicit sentence is never a word */
  if (item.contentType === 'sentence' || item.type === 'sentences') return false;
  if (item.savedFromStory) return true;
  if (item.contentType === 'word') return true;
  const cat = typeof category === 'string' ? category : (category?.['ar-SA'] || category?.['en-US'] || '');
  if (cat === 'مجموعة الكلمات' || item.category === 'مجموعة الكلمات') return true;
  const esText = (item.es || item.translation || item.text || '').trim();
  if (!esText) return false;
  return determineContentType(esText, category || item.category || '') === 'word';
}

export function isSentence(item, category = '') {
  if (!item) return false;
  if (item.savedFromStory) return false;
  const esText = (item.es || item.translation || item.text || '').trim();
  if (!esText) return false;
  /* respect an explicit sentence tag before guessing from the text */
  if (item.contentType === 'sentence' || item.type === 'sentences') return true;
  return determineContentType(esText, category || item.category || '') === 'sentence';
}

export function isPassage(item, category = '') {
  if (!item) return false;
  const esText = (item.es || item.translation || item.text || '').trim();
  return determineContentType(esText, category || item.category || '') === 'passage';
}


