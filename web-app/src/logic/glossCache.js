/* =========================================================================
   glossCache.js — fills the gaps in the local story dictionary.
   Unknown words are translated once and stored forever, so the next reading is
   instant and offline.

   Deliberately avoids Firestore on this path: a story slide needs an answer in
   <1s, and the Firestore read is both slow and unnecessary here. Order:
     Groq (free budget) → MyMemory (free, CORS) → Google (best effort)
   ========================================================================= */

import { getGroqApiKey } from './pronunciationEvaluator';
import { groqChat } from './aiModels';
import { canSpendAI, spendAI } from './aiBudget';
import { cleanSpanishWord } from './wordTranslator';

const KEY = 'repite_gloss_cache_v2';
const LIMIT = 4000;
const WORD_TIMEOUT = 4000;

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

export function normWord(raw) {
  return cleanSpanishWord(String(raw || ''))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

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
    if (keys.length > LIMIT) keys.slice(0, keys.length - LIMIT).forEach((k) => delete cache[k]);
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch (e) {
    /* quota: keep the in-memory cache only */
  }
}

export function getCachedGloss(raw) {
  const key = normWord(raw);
  return key ? load()[key] || '' : '';
}

export function setCachedGloss(raw, translation) {
  const key = normWord(raw);
  const value = String(translation || '').trim();
  if (!key || !value || value === 'ترجمة غير متوفرة') return;
  load()[key] = value;
  persist();
}

export function missingWords(words, localLookup) {
  const seen = new Set();
  const out = [];
  (words || []).forEach((w) => {
    const key = normWord(w);
    if (!key || seen.has(key)) return;
    if (!/[a-záéíóúüñ]/i.test(key)) return;
    if (localLookup && localLookup(w)) return;
    if (getCachedGloss(w)) return;
    seen.add(key);
    out.push(w);
  });
  return out;
}

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(''), ms))]);

/** Keep only plausible single-word / short-phrase glosses. */
function sanitize(text) {
  let t = String(text || '').trim();
  t = t.replace(/[\u064B-\u0652]/g, ''); // strip Arabic diacritics
  t = t.replace(/^[-–—:•*\s]+/, '').replace(/[:؛،.]+$/, '').trim();
  t = t.replace(/^["'«»]+|["'«»]+$/g, '').trim();
  if (!t) return '';
  if (/https?:|www\.|\d{3,}/i.test(t)) return '';
  if (t.split(/\s+/).length > 3) return '';
  if (t.length > 32) return '';
  return t;
}

async function viaGroq(word) {
  const key = getGroqApiKey();
  if (!key || !canSpendAI()) return '';
  const raw = await groqChat({
    key,
    maxTokens: 30,
    messages: [
      {
        role: 'user',
        content: `الكلمة الإسبانية: "${word}"\nأعطني معناها العربي الأقصر (كلمة أو كلمتان كحد أقصى). بدون جملة، بدون شرح، بدون ترقيم، بدون تكرار الكلمة.`,
      },
    ],
  });
  const text = sanitize(raw);
  if (text) spendAI();
  return text;
}

async function viaMyMemory(word) {
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=es|ar`
    );
    if (!res.ok) return '';
    const data = await res.json();

    /* MyMemory returns junk when the match is weak — require a confident hit. */
    const quality = Number(data?.responseData?.match ?? 0);
    const best = Array.isArray(data?.matches)
      ? data.matches
          .filter((m) => m && m.translation && Number(m.quality) >= 70)
          .sort((a, b) => Number(b.quality) - Number(a.quality))[0]
      : null;

    const text = sanitize(
      quality >= 0.55 ? data?.responseData?.translatedText : best ? best.translation : ''
    );
    if (!text) return '';
    if (text.toLowerCase() === word.toLowerCase()) return '';
    return text;
  } catch (e) {
    return '';
  }
}

async function viaGoogle(word) {
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=ar&dt=t&q=${encodeURIComponent(word)}`
    );
    if (!res.ok) return '';
    const data = await res.json();
    return sanitize(data?.[0]?.[0]?.[0] || '');
  } catch (e) {
    return '';
  }
}

/** One word → Arabic, cached forever. Never throws. */
export async function fetchGloss(word) {
  const key = normWord(word);
  if (!key) return '';
  const cached = getCachedGloss(word);
  if (cached) return cached;

  const chain = [viaGroq, viaMyMemory, viaGoogle];
  for (const step of chain) {
    const result = await withTimeout(step(word), WORD_TIMEOUT);
    if (result) {
      setCachedGloss(word, result);
      return result;
    }
  }
  return '';
}

/**
 * Resolve a batch with small concurrency, calling `onResult(word, translation)`
 * for every success so the UI can fill in progressively.
 */
export async function resolveGlosses(words, { concurrency = 3, onResult } = {}) {
  const queue = [...new Set((words || []).map(normWord).filter(Boolean))];
  const found = {};

  const worker = async () => {
    while (queue.length) {
      const word = queue.shift();
      const result = await fetchGloss(word);
      if (result) {
        found[word] = result;
        if (onResult) onResult(word, result);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, queue.length)) }, worker));
  return found;
}

export const GLOSS_CACHE_KEY = KEY;
