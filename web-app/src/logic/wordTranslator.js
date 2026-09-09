// Quick gloss dictionary for common Spanish words
const QuickGlossMap = {
  "yo": "أنا", "tú": "أنت", "él": "هو", "ella": "هي", "usted": "حضرتك",
  "nosotros": "نحن", "ellos": "هم", "ellas": "هن", "ustedes": "أنتم",
  "el": "الـ", "la": "الـ", "los": "الـ", "las": "الـ", "un": "ـ", "una": "ـ",
  "de": "من", "en": "في", "a": "إلى", "por": "لأجل", "para": "لأجل", "con": "مع", "sin": "بدون",
  "y": "و", "o": "أو", "pero": "لكن", "porque": "لأن", "como": "مثل / كيف",
  "que": "الذي / أن", "qué": "ماذا", "quién": "من", "donde": "حيث / أين", "cuándo": "متى",
  "si": "إذا / لو", "sí": "نعم", "no": "لا", "también": "أيضاً", "tampoco": "ولا حتى",
  "aquí": "هنا", "allí": "هناك", "ahora": "الآن", "después": "بعد", "siempre": "دائماً", "nunca": "أبداً",
  "mucho": "كثيراً", "muy": "جداً", "poco": "قليل", "más": "أكثر", "menos": "أقل",
  "bien": "جيداً", "mal": "سيئاً", "hoy": "اليوم", "ayer": "أمس", "mañana": "غداً / صباح",
  "este": "هذا", "esta": "هذه", "estos": "هؤلاء", "estas": "هؤلاء", "ese": "ذلك", "esa": "تلك",
  "bastante": "كافٍ / تماماً / كثيراً", "grande": "كبير", "pequeño": "صغير", "bueno": "جيد", "malo": "سيء",
  "tiempo": "وقت", "día": "يوم", "año": "سنة", "casa": "منزل", "trabajo": "عمل", "vida": "حياة",
  "hay": "يوجد", "es": "يكون (هو)", "son": "يكونون", "soy": "أكون (أنا)", "eres": "تكون (أنت)",
  "está": "موجود / حاله", "están": "موجودون", "estoy": "أنا موجود", "tiene": "لديه", "tienen": "لديهم", "tengo": "عندي",
  "hace": "يفعل / يصنع", "va": "يذهب", "vamos": "نذهب", "voy": "أذهب", "quiere": "يريد", "puede": "يستطيع"
};

export function cleanSpanishWord(raw) {
  if (!raw) return '';
  return raw.replace(/[.,?!¿¡;:()"'{}\[\]]/g, '').trim();
}

export async function translateSpanishWord(rawWord) {
  const clean = cleanSpanishWord(rawWord);
  if (!clean) return '';

  const lower = clean.toLowerCase();
  
  // 1. Check quick dictionary
  if (QuickGlossMap[lower]) {
    return QuickGlossMap[lower];
  }

  // 2. Fetch from Google Translate API
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=ar&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data && data[0] && data[0][0] && data[0][0][0]) {
        return data[0][0][0].trim();
      }
    }
  } catch (err) {
    console.warn("Google translate error, trying fallback:", err);
  }

  // 3. Fallback to MyMemory
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=es|ar`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data?.responseData?.translatedText) {
        return data.responseData.translatedText.trim();
      }
    }
  } catch (e) {
    console.warn("MyMemory error:", e);
  }

  return 'ترجمة غير متوفرة';
}
