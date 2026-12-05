/* Story interlinear gloss dictionary + helpers (extracted from the reader).
   Kept verbatim to preserve behaviour. */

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

export { ComprehensiveGlossMap, cleanArabicGloss, getWordTranslation };

