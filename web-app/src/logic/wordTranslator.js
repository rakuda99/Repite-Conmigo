import { getGroqApiKey } from './pronunciationEvaluator.js';
import { canSpendAI, spendAI } from './aiBudget.js';
// Quick gloss dictionary for common Spanish words
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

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
  return raw.replace(/[.,?!¿¡;:()"'{}[\]]/g, '').trim();
}

function getDocId(text, fromLang, targetLang) {
    const sanitized = text.toLowerCase().replace(/[^a-zA-Z0-9\u0600-\u06FFáéíóúñ]/g, '').substring(0, 50);
    return `${fromLang}_${targetLang}_${sanitized}`;
}



export async function translateSpanishWord(rawWord) {
  const clean = cleanSpanishWord(rawWord);
  if (!clean) return '';

  const lower = clean.toLowerCase();
  
  if (QuickGlossMap[lower]) {
    return QuickGlossMap[lower];
  }

  const fromLang = 'es';
  const targetLang = 'ar';
  const docId = getDocId(clean, fromLang, targetLang);

  try {
      const docRef = doc(db, 'shared_translations', docId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
          const cached = docSnap.data().translation;
          if (cached) return cached; // 0 Tokens 🎉
      }
  } catch (err) {
      console.warn("DB read error:", err);
  }

  let aiTranslation = '';
  const apiKey = getGroqApiKey();

  /* Free-first: never spend AI once today's local budget is exhausted. */
  if (apiKey && canSpendAI()) {
      try {
          const prompt = `أنت مترجم لغوي وقاموسي محترف متخصص في الزوج اللغوي (الإسبانية - العربية). عند ترجمة أي كلمة أو جملة:
إذا كانت جملة: قدّم ترجمة عربية فصيحة، طبيعية، ودقيقة سياقياً دون ترجمة حرفية ركيكة.
إذا كانت كلمة مفردة لها معانٍ متعددة شهيرة (مثل falta): اذكر المعنى الأبرز أولاً، متبوعاً بأهم المعاني الإضافية مفصولة بفواصل بين قوسين، مثال: نقص / غياب (تأتي أيضاً: خطأ، مخالفة) لتثقيف المتعلم بصورة شاملة دون حشو زائد.
لا تضف أي مقدمات أو شروحات جانبية، أخرج نص الترجمة فقط.

النص المطلوب ترجمته:
${clean}`;

          const isGroq = apiKey.startsWith('gsk_');
          
          if (isGroq) {
              const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
                  body: JSON.stringify({
                      model: "llama-3.1-8b-instant",
                      messages: [{ role: "user", content: prompt }],
                      temperature: 0.1
                  })
              });
              const data = await response.json();
              if (data.choices?.[0]?.message?.content) {
                  aiTranslation = data.choices[0].message.content.trim();
                  spendAI();
              }
          } else {
              const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                      contents: [{ parts: [{ text: prompt }] }],
                      generationConfig: { temperature: 0.1 }
                  })
              });
              const data = await response.json();
              if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
                  aiTranslation = data.candidates[0].content.parts[0].text.trim();
              }
          }
      } catch (e) {
          console.warn("AI Translation error:", e);
      }
  }

  // Fallback to Google Translate API
  if (!aiTranslation) {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=ar&dt=t&q=${encodeURIComponent(clean)}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && data[0] && data[0][0] && data[0][0][0]) {
            aiTranslation = data[0][0][0].trim();
          }
        }
      } catch (err) {
        console.warn("Google translate error:", err);
      }
  }

  // Fallback to MyMemory
  if (!aiTranslation) {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=es|ar`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data?.responseData?.translatedText) {
          aiTranslation = data.responseData.translatedText.trim();
        }
      }
    } catch (e) {
      console.warn("MyMemory error:", e);
    }
  }

  if (!aiTranslation) {
      return 'ترجمة غير متوفرة';
  }

  try {
      const docRef = doc(db, 'shared_translations', docId);
      await setDoc(docRef, {
          original: clean,
          translation: aiTranslation,
          fromLang: fromLang,
          targetLang: targetLang
      });
  } catch (err) {
      console.warn("DB write error:", err);
  }

  return aiTranslation;
}

// 6. اعتماد تعديل المستخدم
export async function updateUserTranslation(text, newTranslation, fromLang = 'es', targetLang = 'ar') {
    try {
        const clean = cleanSpanishWord(text);
        if (!clean) return;
        const docId = getDocId(clean, fromLang, targetLang);
        const docRef = doc(db, 'shared_translations', docId);
        await setDoc(docRef, {
            original: clean,
            translation: newTranslation,
            fromLang: fromLang,
            targetLang: targetLang
        });
    } catch (err) {
        console.warn("DB write error:", err);
    }
}
