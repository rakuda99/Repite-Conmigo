/* =========================================================================
   exampleGenerator.js — one good example sentence per word, cached forever.
   Used by the teaching card so the «أمثلة» button is never empty.
   Falls back silently when offline or when the free AI budget is spent.
   ========================================================================= */

import { groqChat } from './aiModels';
import { getGroqApiKey } from './pronunciationEvaluator';
import { canSpendAI, spendAI } from './aiBudget';

const KEY = 'repite_example_cache_v1';
const LIMIT = 1500;

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

const norm = (w) => String(w || '').trim().toLowerCase().replace(/\s+/g, ' ');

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
  } catch (e) {}
}

export function getCachedExample(word) {
  const k = norm(word);
  return k ? load()[k] || null : null;
}

/**
 * Returns { es, ar } for the word — from cache, or generated once through the
 * free AI budget. Returns null when nothing is available.
 */
export async function exampleFor(word, arabicHint = '') {
  const k = norm(word);
  if (!k) return null;
  const cached = getCachedExample(k);
  if (cached) return cached;

  const key = getGroqApiKey();
  if (!key || !canSpendAI()) return null;

  const raw = await groqChat({
    key,
    maxTokens: 140,
    messages: [
      {
        role: 'user',
        content:
          `اكتب جملة إسبانية قصيرة (4 إلى 8 كلمات) من مستوى A1 تستخدم الكلمة "${word}"` +
          (arabicHint ? ` (معناها: ${arabicHint})` : '') +
          '. ثم أعطِ ترجمتها العربية. أخرج JSON فقط بهذا الشكل: {"es":"...","ar":"..."}',
      },
    ],
  });

  if (!raw) return null;

  try {
    const cleaned = raw.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    const es = String(parsed.es || '').trim();
    const ar = String(parsed.ar || '').trim();
    if (!es) return null;
    const value = { es, ar };
    load()[k] = value;
    persist();
    spendAI();
    return value;
  } catch (e) {
    return null;
  }
}

export const EXAMPLE_CACHE_KEY = KEY;
