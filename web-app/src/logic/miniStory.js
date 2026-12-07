/* =========================================================================
   miniStory.js — a four-line story built from the words of one lesson.
   Cached per unit+lesson so it is generated once, readable offline afterwards.
   Falls back to a template story when the AI budget is unavailable.
   ========================================================================= */

import { groqChat } from './aiModels';
import { getGroqApiKey } from './pronunciationEvaluator';
import { canSpendAI, spendAI } from './aiBudget';

const KEY = 'repite_mini_stories_v1';

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

function load() {
  if (cache) return cache;
  if (!isBrowser) return (cache = {});
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? JSON.parse(raw) : {};
    if (!cache || typeof cache !== 'object') cache = {};
  } catch (e) {
    cache = {};
  }
  return cache;
}

function persist() {
  if (!isBrowser || !cache) return;
  try {
    const keys = Object.keys(cache);
    if (keys.length > 200) keys.slice(0, keys.length - 200).forEach((k) => delete cache[k]);
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch (e) {}
}

export function getCachedStory(cacheKey) {
  return load()[cacheKey] || null;
}

/** A local fallback so the feature never blocks on the network. */
function templateStory(items) {
  const w = (i) => (items[i] ? items[i].es : '');
  const a = (i) => (items[i] ? items[i].ar : '');
  return {
    title: 'قصة قصيرة',
    lines: [
      { es: `Hoy aprendo ${w(0) || 'español'}.`, ar: `اليوم أتعلّم ${a(0) || 'الإسبانية'}.` },
      { es: `También digo ${w(1) || 'hola'}.`, ar: `وأقول أيضًا ${a(1) || 'مرحبًا'}.` },
      { es: `Y practico ${w(2) || 'una frase'}.`, ar: `وأتدرّب على ${a(2) || 'جملة'}.` },
      { es: '¡Hasta mañana!', ar: 'إلى الغد!' },
    ],
    source: 'template',
  };
}

/**
 * Returns { title, lines:[{es,ar}] } for the lesson. Generated once and cached.
 */
export async function storyForLesson(unitId, lessonIndex, items) {
  const key = `${unitId || 'u'}:${lessonIndex}`;
  const cached = getCachedStory(key);
  if (cached) return cached;

  const words = (items || []).slice(0, 6).map((i) => i.es).filter(Boolean);
  if (!words.length) return null;

  const apiKey = getGroqApiKey();
  if (!apiKey || !canSpendAI()) {
    const fallback = templateStory(items);
    load()[key] = fallback;
    persist();
    return fallback;
  }

  const raw = await groqChat({
    key: apiKey,
    maxTokens: 320,
    messages: [
      {
        role: 'user',
        content:
          'اكتب قصة قصيرة جدًا (4 أسطر) بالإسبانية لمستوى A1 مبتدئ، بجمل قصيرة صحيحة نحويًا وطبيعية، ' +
          `تستخدم هذه الكلمات أو عباراتها: ${words.join(', ')}. ` +
          'لا تكرر الكلمة أكثر من مرة، ولا تستخدم تراكيب معقدة. ثم ترجم كل سطر إلى العربية.' +
          'أخرج JSON فقط: {"title":"عنوان قصير بالعربية","lines":[{"es":"...","ar":"..."}]}',
      },
    ],
  });

  if (!raw) {
    const fallback = templateStory(items);
    load()[key] = fallback;
    persist();
    return fallback;
  }

  try {
    const cleaned = raw.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('no json');
    const parsed = JSON.parse(match[0]);
    const lines = (parsed.lines || [])
      .map((l) => ({ es: String(l.es || '').trim(), ar: String(l.ar || '').trim() }))
      .filter((l) => l.es);
    if (!lines.length) throw new Error('empty');
    const story = { title: String(parsed.title || 'قصة قصيرة').trim(), lines, source: 'ai' };
    load()[key] = story;
    persist();
    spendAI();
    return story;
  } catch (e) {
    const fallback = templateStory(items);
    load()[key] = fallback;
    persist();
    return fallback;
  }
}

export const MINI_STORY_KEY = KEY;
