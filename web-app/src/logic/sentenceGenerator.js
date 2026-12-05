// Dynamic Sentence Generator for Web/Desktop App
// Offline-first real sentences: local cache -> bundled DB -> online search. No AI tokens.

const exampleCache = new Map();

// High frequency native Spanish words curated database
const CURATED_EXAMPLES = {
  // Family
  "tía": [
    { es: "Mi tía vive en Madrid y cocina muy rico.", ar: "عمتي/خالتي تعيش في مدريد وتطبخ طعاماً لذيذاً جداً." },
    { es: "Ayer fui al cine con mi tía favorita.", ar: "بالأمس ذهبت إلى السينما مع عمتي/خالتي المفضلة." },
    { es: "¿Cuándo viene tu tía de visita?", ar: "متى ستأتي عمتك/خالتك للزيارة؟" }
  ],
  "tío": [
    { es: "Mi tío trabaja como médico en el hospital.", ar: "عمي/خالي يعمل طبيباً في المستشفى." },
    { es: "Mi tío me regaló un libro interesante.", ar: "أهداني عمي/خالي كتاباً شيقاً." },
    { es: "Vamos a la casa de mi tío este fin de semana.", ar: "سنذهب إلى منزل عمي/خالي في نهاية هذا الأسبوع." }
  ],
  "madre": [
    { es: "Mi madre prepara el mejor café por la mañana.", ar: "أمي تعد أفضل قهوة في الصباح." },
    { es: "Quiero mucho a mi madre.", ar: "أنا أحب أمي كثيراً." },
    { es: "Mi madre habla tres idiomas perfectamente.", ar: "أمي تتحدث ثلاث لغات بطلاقة." }
  ],
  "padre": [
    { es: "Mi padre llega del trabajo por la tarde.", ar: "يعود أبي من العمل في المساء." },
    { es: "Aprendí a conducir con mi padre.", ar: "تعلمت القيادة مع أبي." },
    { es: "Mi padre lee el periódico todos los días.", ar: "يقرأ أبي الجريدة كل يوم." }
  ],
  "hermano": [
    { es: "Mi hermano mayor estudia en la universidad.", ar: "أخي الأكبر يدرس في الجامعة." },
    { es: "Juego al fútbol con mi hermano los domingos.", ar: "ألعب كرة القدم مع أخي أيام الأحد." },
    { es: "¿Tienes un hermano o una hermana?", ar: "هل لديك أخ أو أخت؟" }
  ],
  "hermana": [
    { es: "Mi hermana pequeña toca el piano muy bien.", ar: "أختي الصغيرة تعزف على البيانو بشكل ممتاز." },
    { es: "Salí de compras con mi hermana ayer.", ar: "خرجت للتسوق مع أختي بالأمس." },
    { es: "Mi hermana vive en otra ciudad bonita.", ar: "أختي تعيش في مدينة أخرى جميلة." }
  ],
  "abuelo": [
    { es: "Mi abuelo me cuenta historias increíbles del pasado.", ar: "جدي يروي لي قصصاً رائعة من الماضي." },
    { es: "Visito a mi abuelo todos los viernes.", ar: "أزور جدي كل يوم جمعة." },
    { es: "El abuelo tiene el pelo blanco y corto.", ar: "الجد لديه شعر أبيض وقصير." }
  ],
  "abuela": [
    { es: "La abuela siempre hace pasteles deliciosos.", ar: "الجدة دائماً تصنع كعكات لذيذة." },
    { es: "Mi abuela tiene un jardín lleno de flores.", ar: "جدتي لديها حديقة مليئة بالزهور." },
    { es: "Abrazo a mi abuela con mucho cariño.", ar: "أعانق جدتي بكل مودة وحب." }
  ],
  "hijo": [
    { es: "Mi hijo está aprendiendo a leer y escribir.", ar: "ابني يتعلم القراءة والكتابة." },
    { es: "El hijo de mi vecino es muy simpático.", ar: "ابن جاري لطيف جداً." },
    { es: "Paseo por el parque con mi hijo.", ar: "أتنزه في الحديقة مع ابني." }
  ],
  "hija": [
    { es: "Mi hija tiene diez años y le gusta pintar.", ar: "ابنتي تبلغ من العمر عشر سنوات وتحب الرسم." },
    { es: "Llevo a mi hija a la escuela cada mañana.", ar: "آخذ ابنتي إلى المدرسة كل صباح." },
    { es: "Mi hija sacó las mejores notas en la clase.", ar: "حصلت ابنتي على أعلى الدرجات في الفصل." }
  ],
  // Body Parts
  "oreja": [
    { es: "Me duele la oreja izquierda hoy.", ar: "تؤلمني أذني اليسرى اليوم." },
    { es: "Escucho el canto de los pájaros con atención.", ar: "أستمع لغناء الطيور باهتمام." },
    { es: "El médico me examinó la oreja con cuidado.", ar: "فحص الطبيب أذني بعناية." }
  ],
  "orejas": [
    { es: "El conejo tiene orejas muy largas y suaves.", ar: "الأرنب لديه أذنان طويلتان جداً وناعمتان." },
    { es: "Escucho música con mis dos orejas.", ar: "أستمع إلى الموسيقى بأذني الاثنتين." },
    { es: "Uso auriculares en las orejas para estudiar.", ar: "أستخدم سماعات في أذني للدراسة." }
  ],
  "pelo": [
    { es: "Ella tiene el pelo negro y muy brillante.", ar: "هي لديها شعر أسود ولامع جداً." },
    { es: "Necesito cortarme el pelo esta semana.", ar: "أحتاج إلى قص شعري هذا الأسبوع." },
    { es: "El viento le mueve el pelo suavemente.", ar: "الرياح تحرك شعرها بلطف." }
  ],
  "cabeza": [
    { es: "Me duele la cabeza después de un largo día.", ar: "يؤلمني رأسي بعد يوم عمل طويل." },
    { es: "Ponte un sombrero para proteger la cabeza del sol.", ar: "ضع قبعة لحماية رأسك من الشمس." },
    { es: "Tengo muchas ideas buenas en la cabeza.", ar: "لدي الكثير من الأفكار الجيدة في رأسي." }
  ],
  "ojo": [
    { es: "Me entró un poco de polvo en el ojo.", ar: "دخل بعض الغبار في عيني." },
    { es: "El médico me revisó el ojo derecho.", ar: "فحص الطبيب عيني اليمنى." },
    { es: "Cierra un ojo y mira la imagen.", ar: "أغلق عيناً واحدة وانظر إلى الصورة." }
  ],
  "ojos": [
    { es: "Ella tiene los ojos negros y muy bonitos.", ar: "لديها عينان سوداوان وجميلتان جداً." },
    { es: "Abre los ojos y mira la hermosa vista.", ar: "افتح عينيك وانظر إلى المنظر الجميل." },
    { es: "Cierra los ojos y descansa un momento.", ar: "أغلق عينيك واسترح للحظة." }
  ],
  "nariz": [
    { es: "Uso la nariz para respirar aire fresco.", ar: "أستخدم الأنف لتنفس الهواء النقي." },
    { es: "Tengo la nariz tapada por el resfriado.", ar: "أنفي مسدود بسبب نزلة البرد." },
    { es: "El perfume tiene un olor agradable para la nariz.", ar: "العطر له رائحة زكية ومحببة." }
  ],
  "boca": [
    { es: "El niño abre la boca para comer pan.", ar: "يفتح الطفل فمه ليأكل الخبز." },
    { es: "Abre la boca para que el dentista te revise.", ar: "افتح فمك لكي يفحصك طبيب الأسنان." },
    { es: "Siempre tiene una sonrisa bonita en la boca.", ar: "دائماً ما تعلو فمه ابتسامة جميلة." }
  ],
  "mano": [
    { es: "Lavo mis manos con agua tibia y jabón.", ar: "أغسل يدي بالماء الدافئ والصابون." },
    { es: "Dame la mano para cruzar la calle con cuidado.", ar: "أعطني يدك لنعبر الشارع بحذر." },
    { es: "Escribo notas rápidas con mi mano derecha.", ar: "أكتب ملاحظات سريعة بيدي اليمنى." }
  ],
  "pie": [
    { es: "Camino con mis pies sobre la arena fría del mar.", ar: "أمشي بقدمي على رمال البحر الباردة." },
    { es: "Me lastimé el pie jugando al fútbol ayer.", ar: "أصبت في قدمي أثناء لعب كرة القدم أمس." },
    { es: "Prefiero ir a pie porque el lugar está cerca.", ar: "أفضل الذهاب سيراً على الأقدام لأن المكان قريب." }
  ],
  "brazo": [
    { es: "Mi hermano tiene brazos fuertes por el gimnasio.", ar: "أخي لديه ذراعان قويتان بسبب الجيم." },
    { es: "Llevo las bolsas pesadas en el brazo.", ar: "أحمل الحقائب الثقيلة على ذراعي." },
    { es: "Me duele el brazo después de hacer ejercicio.", ar: "يؤلمني ذراعي بعد ممارسة الرياضة." }
  ],
  "pierna": [
    { es: "Ella tiene piernas largas para correr rápido.", ar: "لديها ساقان طويلتان للجري سريعاً." },
    { es: "Descanso las piernas después de caminar mucho.", ar: "أريح ساقي بعد المشي لفترة طويلة." },
    { es: "El jugador tiene mucha fuerza en la pierna.", ar: "اللاعب يمتلك قوة كبيرة في ساقه." }
  ],
  // Common Essentials
  "casa": [
    { es: "Mi casa está cerca de la estación de tren.", ar: "بيتي يقع بالقرب من محطة القطار." },
    { es: "Quiero comprar una casa con jardín grande.", ar: "أريد شراء منزل به حديقة كبيرة." },
    { es: "Hoy me quedo en casa para descansar.", ar: "اليوم سأبقى في المنزل لأرتاح." }
  ],
  "amigo": [
    { es: "Mi mejor amigo vive en otra ciudad bonita.", ar: "صديقي المقرب يعيش في مدينة أخرى جميلة." },
    { es: "Ayer me encontré con un viejo amigo.", ar: "بالأمس التقيت بصديق قديم." },
    { es: "Es maravilloso tener un amigo de confianza.", ar: "من الرائع أن تمتلك صديقاً موثوقاً." }
  ],
  "comida": [
    { es: "La comida española es muy deliciosa y variada.", ar: "الطعام الإسباني لذيذ ومتنوع جداً." },
    { es: "¿Qué comida quieres preparar para la cena?", ar: "ما هو الطعام الذي تريد إعداده للعشاء؟" },
    { es: "Disfrutamos de una comida fantástica juntos.", ar: "استمتعنا بوجبة طعام رائعة معاً." }
  ],
  "agua": [
    { es: "Bebo dos litros de agua todos los días.", ar: "أشرب لترين من الماء كل يوم." },
    { es: "¿Me puedes dar un vaso de agua fría, por favor?", ar: "هل يمكنك إعطائي كوب ماء بارد من فضلك؟" },
    { es: "El agua limpia es fundamental para la salud.", ar: "الماء النظيف أساسي جداً للصحة." }
  ],
  "libro": [
    { es: "Estoy leyendo un libro muy interesante ahora.", ar: "أنا أقرأ كتاباً شيقاً جداً الآن." },
    { es: "Compré este libro en la librería central.", ar: "اشتريت هذا الكتاب من المكتبة المركزية." },
    { es: "¿Cuál es tu libro favorito?", ar: "ما هو كتابك المفضل؟" }
  ],
  "trabajo": [
    { es: "Tengo mucho trabajo importante esta semana.", ar: "لدي الكثير من العمل المهم هذا الأسبوع." },
    { es: "Me gusta mi trabajo porque aprendo cosas nuevas.", ar: "أحب عملي لأنني أتعلم أشياء جديدة." },
    { es: "Terminé el trabajo a tiempo hoy.", ar: "أنهيت العمل في الوقت المحدد اليوم." }
  ],
  "tiempo": [
    { es: "Hoy hace muy buen tiempo en la ciudad.", ar: "الطقس جميل جداً اليوم في المدينة." },
    { es: "No tengo suficiente tiempo para terminar todo.", ar: "ليس لدي وقت كافٍ لإنهاء كل شيء." },
    { es: "Paso mucho tiempo practicando español.", ar: "أقضي وقتاً كبيراً في ممارسة اللغة الإسبانية." }
  ],
  "ciudad": [
    { es: "Esta ciudad es muy moderna y tranquila.", ar: "هذه المدينة حديثة جداً وهادئة." },
    { es: "Caminé por el centro histórico de la ciudad.", ar: "مشيت في المركز التاريخي للمدينة." },
    { es: "¿Te gustaría vivir en una ciudad grande?", ar: "هل ترغب في العيش في مدينة كبيرة؟" }
  ],
  "coche": [
    { es: "Mi coche está aparcado enfrente de la casa.", ar: "سيارتي متوقفة أمام المنزل." },
    { es: "Viajamos en coche hasta la costa el fin de semana.", ar: "سافرنا بالسيارة إلى الساحل في عطلة نهاية الأسبوع." },
    { es: "Necesito lavar el coche hoy por la tarde.", ar: "أحتاج لغسل السيارة اليوم بعد الظهر." }
  ]
};

// ============================================================================
// Offline-first example sentences: local -> bundled DB -> online (zero AI tokens)
// ============================================================================
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import SENTENCES_DB from '../data/sentences_db.json';

const TATOEBA_SEARCH_ENDPOINT = 'https://tatoeba.org/en/api_v0/search';
const MYMEMORY_ENDPOINT = 'https://api.mymemory.translated.net/get';
const GOOGLE_TRANSLATE_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';
const TATOEBA_TIMEOUT = 8000;
const TRANSLATE_TIMEOUT = 6000;
const MAX_SENTENCE_LENGTH = 90;
const MIN_SENTENCE_LENGTH = 12;
const MAX_TRANSLATION_CALLS = 3;

// Placeholder payloads that must never reach the UI nor the cache
const LEGACY_PLACEHOLDER_RE = /ejemplo no disponible|no hay ejemplos|ejemplos no disponibles|لا تتوفر أمثلة|أمثلة غير متوفرة/i;

const isNativePlatform = () => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

/** Accent/case insensitive key used for every local lookup (DB + fallback) */
const normalizeKey = (value) => String(value || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9\s\u0600-\u06ff]/gu, '')
  .replace(/\s+/g, ' ')
  .trim();

/** Pre-bundled database: normalized key -> real sentence (no network needed) */
const BUNDLED_DB = (() => {
  const map = new Map();
  for (const [key, value] of Object.entries(SENTENCES_DB || {})) {
    if (value && value.es && value.ar) {
      map.set(normalizeKey(key), { es: value.es.trim(), ar: value.ar.trim() });
    }
  }
  return map;
})();

/** Look up a word (or the whole card text) in the bundled database */
function lookupBundled(text) {
  const full = normalizeKey(text);
  if (!full) return null;
  if (BUNDLED_DB.has(full)) return BUNDLED_DB.get(full);
  const first = full.split(' ')[0];
  if (first && BUNDLED_DB.has(first)) return BUNDLED_DB.get(first);
  return null;
}

const decodeEntities = (value) => {
  const raw = String(value || '');
  if (!raw.includes('&')) return raw;
  try {
    return new DOMParser().parseFromString(raw, 'text/html').documentElement.textContent || raw;
  } catch {
    return raw
      .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }
};

const isUsableSentence = (text) => {
  if (typeof text !== 'string') return false;
  const clean = text.trim();
  if (clean.length < MIN_SENTENCE_LENGTH || clean.length > MAX_SENTENCE_LENGTH) return false;
  if (LEGACY_PLACEHOLDER_RE.test(clean)) return false;
  return true;
};

/**
 * CORS-safe JSON GET.
 * On Android/iOS the request goes through the native HTTP bridge (CapacitorHttp),
 * which bypasses CORS entirely; on the web it uses fetch with an explicit timeout
 * (AbortSignal.timeout is not available on older WebViews).
 */
async function requestJson(url, timeoutMs = TATOEBA_TIMEOUT) {
  if (isNativePlatform()) {
    const res = await CapacitorHttp.request({
      url,
      method: 'GET',
      connectTimeout: timeoutMs,
      readTimeout: timeoutMs
    });
    if (res.status < 200 || res.status >= 300) throw new Error(`HTTP ${res.status}`);
    return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Tatoeba nests translations as translations -> [ { lang, text } ] (sometimes flattened one level)
const extractArabic = (result) => {
  const groups = Array.isArray(result?.translations) ? result.translations : [];
  for (const group of groups) {
    const items = Array.isArray(group) ? group : (group && typeof group === 'object' ? [group] : []);
    for (const item of items) {
      const text = typeof item?.text === 'string' ? item.text.trim() : '';
      if (item?.lang === 'ara' && text) return text;
    }
  }
  return '';
};

const isUsableArabic = (value) => typeof value === 'string' && /[\u0600-\u06ff]/.test(value.trim());

// Free Spanish -> Arabic translators, used only when Tatoeba has no linked Arabic sentence
async function translateWithMyMemory(sentence) {
  try {
    const data = await requestJson(
      `${MYMEMORY_ENDPOINT}?q=${encodeURIComponent(sentence)}&langpair=es|ar`,
      TRANSLATE_TIMEOUT
    );
    const translated = decodeEntities(data?.responseData?.translatedText || '').trim();
    if (!translated || /MYMEMORY WARNING/i.test(translated)) return '';
    return translated;
  } catch {
    return '';
  }
}

async function translateWithGoogle(sentence) {
  try {
    const data = await requestJson(
      `${GOOGLE_TRANSLATE_ENDPOINT}?client=gtx&sl=es&tl=ar&dt=t&q=${encodeURIComponent(sentence)}`,
      TRANSLATE_TIMEOUT
    );
    if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
    const text = decodeEntities(data[0].map(seg => seg?.[0] || '').join('')).trim();
    return isUsableArabic(text) ? text : '';
  } catch {
    return '';
  }
}

async function translateToArabic(sentence) {
  return (await translateWithMyMemory(sentence)) || (await translateWithGoogle(sentence));
}

async function searchTatoeba(cleanWord) {
  const url = `${TATOEBA_SEARCH_ENDPOINT}?from=spa&query=${encodeURIComponent(cleanWord)}&sort=relevance`;
  const data = await requestJson(url, TATOEBA_TIMEOUT);
  return Array.isArray(data?.results) ? data.results : [];
}

/**
 * Fetch one real natural Spanish sentence containing the word, with its Arabic translation.
 * Returns null when nothing real is available (no fabricated placeholder is ever returned).
 */
export async function fetchRealSentence(word) {
  const cleanWord = normalizeKey(word);
  if (!cleanWord) return null;

  try {
    const results = await searchTatoeba(cleanWord);
    const candidates = results.filter(r => isUsableSentence(r?.text));
    if (candidates.length === 0) return null;

    for (const candidate of candidates) {
      const spanishSentence = candidate.text.trim();
      const arabicTranslation = extractArabic(candidate) || (await translateToArabic(spanishSentence));
      if (isUsableArabic(arabicTranslation)) {
        return { es: spanishSentence, ar: arabicTranslation };
      }
    }
    return null;
  } catch (error) {
    console.warn("Failed to fetch sentence from Tatoeba:", error);
    return null;
  }
}

// Collect several real sentences so the learner can cycle through them
async function fetchTatoebaExamples(queryWord, maxExamples = 5) {
  try {
    const results = await searchTatoeba(queryWord);
    const seen = new Set();
    const withDirectArabic = [];
    const needingTranslation = [];

    for (const r of results) {
      if (withDirectArabic.length + needingTranslation.length >= maxExamples) break;
      const es = typeof r?.text === 'string' ? r.text.trim() : '';
      if (!isUsableSentence(es)) continue;
      const key = es.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const ar = extractArabic(r);
      if (isUsableArabic(ar)) withDirectArabic.push({ es, ar });
      else needingTranslation.push(es);
    }

    const toTranslate = needingTranslation.slice(0, MAX_TRANSLATION_CALLS);
    const translated = toTranslate.length > 0
      ? await Promise.all(toTranslate.map(sentence => translateToArabic(sentence).then(ar => ({ es: sentence, ar }))))
      : [];

    return [...withDirectArabic, ...translated.filter(t => isUsableArabic(t.ar))]
      .slice(0, maxExamples);
  } catch (e) {
    console.warn("Tatoeba fetch failed:", e);
    return [];
  }
}

// Strict Anti-Template Filter
function isGoodExample(ex) {
  if (!ex || !ex.es) return false;
  const s = ex.es.toLowerCase();

  // No quotes or brackets around words
  if (s.includes('"') || s.includes("'") || s.includes("«") || s.includes("»")) return false;

  // No synthetic template phrases
  const badPhrases = [
    'intento usar', 'aprender y practicar', 'escuché la palabra',
    'el significado de', 'qué significa', 'se usa la palabra',
    'la palabra', 'esta palabra'
  ];

  for (const bad of badPhrases) {
    if (s.includes(bad)) return false;
  }

  return true;
}

// Strip legacy placeholder payloads that were cached by older versions
function sanitizeCachedExamples(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of list) {
    const es = typeof item?.es === 'string' ? item.es.trim() : '';
    const ar = typeof item?.ar === 'string' ? item.ar.trim() : '';
    if (!es) continue;
    if (LEGACY_PLACEHOLDER_RE.test(es) || LEGACY_PLACEHOLDER_RE.test(ar)) continue;
    const key = es.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ es, ar });
  }
  return clean;
}

const buildCacheKey = (targetWord) => {
  const rawClean = String(targetWord || '').replace(/[.,!?;:🔴]/gu, '').trim();
  return rawClean.split(/[\s/,;]+/)[0]?.toLowerCase() || rawClean.toLowerCase();
};

const readCache = (cacheKey) => {
  try {
    const localData = localStorage.getItem(cacheKey);
    if (!localData) return [];
    const parsed = sanitizeCachedExamples(JSON.parse(localData));
    if (parsed.length > 0) return parsed;
    localStorage.removeItem(cacheKey);
  } catch (e) {
    console.warn("LocalStorage access failed:", e);
  }
  return [];
};

const writeCache = (cacheKey, results) => {
  exampleCache.set(cacheKey, results);
  try {
    localStorage.setItem(cacheKey, JSON.stringify(results));
  } catch (e) {}
};

/** Drop both memory and local caches for a word so the next call hits the network again */
export function clearExamplesCache(targetWord) {
  const firstWord = buildCacheKey(targetWord);
  if (!firstWord) return;
  const cacheKey = `repite_examples_${firstWord}`;
  exampleCache.delete(cacheKey);
  try {
    localStorage.removeItem(cacheKey);
  } catch (e) {
    console.warn("LocalStorage access failed:", e);
  }
}

/**
 * Permanently store a user written example so it is served offline forever.
 * Returns the merged list, or null when the Spanish sentence is empty.
 */
export function saveCustomExample(targetWord, es, ar) {
  const cleanEs = String(es || '').trim();
  const cleanAr = String(ar || '').trim();
  const firstWord = buildCacheKey(targetWord);
  if (!cleanEs || !firstWord) return null;

  const cacheKey = `repite_examples_${firstWord}`;
  const existing = readCache(cacheKey).filter(item => item.es !== cleanEs);
  const merged = [{ es: cleanEs, ar: cleanAr }, ...existing].slice(0, 5);
  writeCache(cacheKey, merged);
  return merged;
}

/**
 * Real example sentences (Spanish + Arabic) for a word, resolved without ever
 * blocking the study flow:
 *   Tier 1 — memory cache, localStorage, and the example already stored on the card
 *   Tier 2 — bundled offline database (CURATED_EXAMPLES + sentences_db.json)
 *   Tier 3 — live search (Tatoeba + free translation) then saved to localStorage forever
 * Never returns a fabricated sentence: an empty array means "no real sentence available",
 * and the caller must offer a custom-example action instead of an error card.
 *
 * @param {string} targetWord
 * @param {{ example?: {es?:string, ar?:string}, forceOnline?: boolean }} options
 */
export async function getDynamicExamples(targetWord, options = {}) {
  if (!targetWord) return [];

  const firstWord = buildCacheKey(targetWord);
  if (!firstWord) return [];

  // Format: repite_examples_palabra
  const cacheKey = `repite_examples_${firstWord}`;
  const { example, forceOnline } = options;

  // Tier 1a. Memory Cache
  if (!forceOnline && exampleCache.has(cacheKey)) {
    return exampleCache.get(cacheKey);
  }

  // Tier 1b. LocalStorage (offline-first) + keep the card's own example for later
  if (!forceOnline) {
    const stored = readCache(cacheKey);
    const own = sanitizeCachedExamples([example])[0];
    if (own && !stored.some(item => item.es === own.es)) {
      const merged = [own, ...stored].slice(0, 5);
      writeCache(cacheKey, merged);
      return merged;
    }
    if (stored.length > 0) return stored;
  }

  // Tier 2. Fully offline sources: curated dictionary + pre-bundled database
  if (!forceOnline) {
    const local = sanitizeCachedExamples([
      ...(CURATED_EXAMPLES[firstWord] || []),
      ...(lookupBundled(targetWord) ? [lookupBundled(targetWord)] : [])
    ]);
    if (local.length > 0) {
      writeCache(cacheKey, local);
      return local;
    }
  }

  // Tier 3. Online search (CORS-safe transport), then cached permanently
  const fetched = (await fetchTatoebaExamples(normalizeKey(targetWord), 5)).filter(isGoodExample);
  const own = sanitizeCachedExamples([example])[0];
  const results = sanitizeCachedExamples([
    ...(own ? [own] : []),
    ...fetched
  ]).slice(0, 5);

  if (results.length === 0) return [];

  writeCache(cacheKey, results);
  return results;
}
