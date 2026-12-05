import { calculateSimilarity } from './levenshtein';
import { canSpendAI, spendAI } from './aiBudget';

/**
 * No key is committed to this repository.
 * Provide one at build time via the VITE_GROQ_KEY environment variable, or let
 * the learner paste their own key in Settings → متقدّم (stored on device only).
 * Everything still works without a key: scoring falls back to the transcript
 * comparison and the local acoustic analysis.
 */
export const DEFAULT_GROQ_KEY = (
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GROQ_KEY) || ''
).trim();

export function getGroqApiKey() {
  const groqSaved = (localStorage.getItem('repite_groq_api_key') || '').trim();
  if (groqSaved && groqSaved.startsWith('gsk_')) return groqSaved;

  const geminiSaved = (localStorage.getItem('repite_gemini_api_key') || '').trim();
  if (geminiSaved && geminiSaved.startsWith('gsk_')) return geminiSaved;

  return DEFAULT_GROQ_KEY;
}

/**
 * Evaluates Spanish pronunciation using AI (Groq Whisper)
 * or Acoustic Analysis if completely offline.
 */
export async function evaluatePronunciation(audioBlob, expectedText, fallbackTranscript = '') {
  const cleanExpected = (expectedText || '').trim();
  const groqKey = getGroqApiKey();

  // 1. If Groq API Key is available (and today's free budget allows), use Whisper
  if (groqKey && audioBlob && audioBlob.size > 800 && canSpendAI()) {
    try {
      const match = groqKey.match(/[\w.-]+/);
      const cleanKey = match ? match[0] : groqKey;

      const formData = new FormData();
      formData.append('file', audioBlob, 'speech.webm');
      formData.append('model', 'whisper-large-v3-turbo');
      formData.append('language', 'es');
      formData.append('temperature', '0.0');

      const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cleanKey}`
        },
        body: formData,
        signal: AbortSignal.timeout(10000)
      });

      if (response.ok) {
        const data = await response.json();
        const transcribedText = (data.text || '').trim();
        spendAI();
        
        if (transcribedText) {
          const sim = calculateSimilarity(cleanExpected, transcribedText);
          let grade = 'ممتاز 🌟';
          let feedback = 'نطق سليم ودقيق ومخارج حروف واضحة جداً!';

          if (sim >= 95) {
            grade = 'نطق احترافي ومطابق 🌟';
            feedback = 'نطق متقن تماماً مطابق للمتحدث الأصلي!';
          } else if (sim >= 80) {
            grade = 'جيد جداً 🌟';
            feedback = 'نطق ممتاز ومخارج حروف واضحة!';
          } else if (sim >= 60) {
            grade = 'جيد 👍';
            feedback = 'نطق جيد وقريب من النطق السليم مع بعض الملاحظات.';
          } else if (sim >= 40) {
            grade = 'محاولة جيدة 🎯';
            feedback = 'محاولة جيدة، لكن هناك كلمات أو مقاطع غير دقيقة. حاول إيضاح مخارج الحروف والتأني.';
          } else {
            grade = '⚠️ نطق غير مطابق أو غير واضح';
            feedback = 'النطق يختلف عن المطلوب تماماً. استمع للنطق الأصلي وحاول التكرار بوضوح.';
          }

          return {
            score: sim,
            transcribedText,
            feedback,
            grade,
            isAiWhisper: true
          };
        }
      } else {
        const errData = await response.text();
        console.warn("Groq Whisper API returned error:", response.status, errData);
      }
    } catch (whisperErr) {
      console.warn("Groq Whisper evaluation fallback:", whisperErr);
    }
  }

  // 2. If fallback text from WebSpeech is available:
  if (fallbackTranscript && fallbackTranscript.trim()) {
    const sim = calculateSimilarity(cleanExpected, fallbackTranscript);
    let grade = sim >= 90 ? 'نطق احترافي 🌟' : sim >= 75 ? 'جيد جداً 👍' : sim >= 45 ? 'محاولة جيدة 🎯' : '⚠️ نطق غير مطابق أو غير واضح';
    let feedback = sim >= 75 
      ? 'نطق واضح ومفهوم ومتناسق مع الجملة المطلوبة!' 
      : sim >= 45
      ? 'نطق مفهوم مع وجود بعض المقاطع التي يمكن تحسينها.'
      : 'النطق غير مطابق للكلمة أو الجملة المطلوبة. أعد المحاولة بوضوح.';
    return {
      score: sim,
      transcribedText: fallbackTranscript,
      feedback,
      grade,
      isAiWhisper: false
    };
  }

  // 3. Nothing usable: be honest instead of showing a misleading 0%
  const audioTooShort = !audioBlob || audioBlob.size < 800;
  return {
    score: null,
    transcribedText: null,
    feedback: audioTooShort
      ? 'التسجيل قصير جدًا أو لم يبدأ الميكروفون. اضغط الميكروفون وتحدث ثم اضغط مرة أخرى للإيقاف.'
      : 'لم يصل أي نص من الميكروفون لتحليل النطق. تأكد من صلاحية الميكروفون ومن وجود صوت واضح، ثم أعد المحاولة.',
    grade: 'تعذّر تحليل النطق',
    isAiWhisper: false,
    isInconclusive: true,
  };
}
