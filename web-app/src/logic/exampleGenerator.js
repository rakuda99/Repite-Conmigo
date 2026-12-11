/* =========================================================================
   exampleGenerator.js — one good example sentence per word, cached forever.
   Used by the teaching card so the «أمثلة» button is never empty.
   Falls back silently when offline or when the free AI budget is spent.
   ========================================================================= */

import { groqChat } from './aiModels';
import { getGroqApiKey } from './pronunciationEvaluator';
import { canSpendAI, spendAI } from './aiBudget';
import NIGHTLY from '../data/nightlyExamples.json';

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
  } catch {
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
  } catch {}
}

/* examples produced ahead of time by tools/nightly-local.mjs (offline bank) */
function nightlyBank(word) {
  const k = norm(word);
  if (!k) return null;
  const items = NIGHTLY[k];
  return Array.isArray(items) && items.length ? items : null;
}

export function getCachedExample(word) {
  const k = norm(word);
  return k ? load()[k] || null : null;
}

/**
 * Returns { es, ar } for the word — from cache, or generated once through the
 * free AI budget. Returns null when nothing is available.
 */
/** Returns a list of { es, ar } examples for the word (cached, generated once). */
export async function examplesFor(word, arabicHint = '') {
  const k = norm(word);
  if (!k) return [];
  const prebuilt = nightlyBank(word);
  if (prebuilt) return prebuilt;
  const cached = load()[k];
  if (Array.isArray(cached) && cached.length) return cached;
  if (cached && cached.es) return [cached];

  const key = getGroqApiKey();
  if (!key || !canSpendAI()) return [];

  const raw = await groqChat({
    key,
    maxTokens: 320,
    messages: [
      {
        role: 'user',
        content:
          `اكتب 3 جمل إسبانية قصيرة (4 إلى 8 كلمات) من مستوى A1، كل واحدة تستخدم الكلمة "${word}"` +
          (arabicHint ? ` (معناها: ${arabicHint})` : '') +
          '، وجملًا مختلفة عن بعضها. ثم أعطِ ترجمة كل جملة إلى العربية. ' +
          'أخرج JSON فقط: {"items":[{"es":"...","ar":"..."}]}',
      },
    ],
  });
  if (!raw) return [];

  try {
    const cleaned = raw.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return [];
    const parsed = JSON.parse(match[0]);
    const items = (parsed.items || [])
      .map((x) => ({ es: String(x.es || '').trim(), ar: String(x.ar || '').trim() }))
      .filter((x) => x.es)
      .slice(0, 3);
    if (!items.length) return [];
    load()[k] = items;
    persist();
    spendAI();
    return items;
  } catch {
    return [];
  }
}

/** Single-example helper kept for callers that only need one. */
export async function exampleFor(word, arabicHint = '') {
  const list = await examplesFor(word, arabicHint);
  return list[0] || null;
}



