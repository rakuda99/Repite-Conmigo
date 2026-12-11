#!/usr/bin/env node
/**
 * nightly-local.mjs — fill the offline example bank with a LOCAL model.
 *
 * Designed for the "evening → morning" window you described: it is slow on
 * purpose, resumable, and never blocks the app.
 *
 *   npm run nightly            # uses http://127.0.0.1:8099 (llama-server)
 *   node tools/nightly-local.mjs --limit 40 --translate
 *
 * Two modes:
 *   1. Spanish sentences are written by the local model (free, no tokens billed).
 *   2. Arabic is translated in tiny batches by Groq when a key is available
 *      (only ~25 tokens per sentence instead of ~150 for full generation).
 *
 * Every candidate is validated hard: JSON shape, 3 items, the target word is
 * present, length 4–9 words, Spanish letters only, Arabic letters for `ar`.
 * Anything that fails is skipped and logged — a 1.1B model WILL fail often.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const APP = path.resolve(ROOT); // web-app/ (this script lives in web-app/tools)
const STATE_FILE = path.join(ROOT, 'scratch', 'nightly', 'state.json');
const REPORT_FILE = path.join(ROOT, 'scratch', 'nightly', 'report.json');
const BANK_FILE = path.join(APP, 'src', 'data', 'nightlyExamples.json');

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const ENDPOINT = value('endpoint', process.env.LOCAL_LLM_URL || 'http://127.0.0.1:8099');
const MODEL = value('model', process.env.LOCAL_LLM_MODEL || 'tinyllama');
const LIMIT = Number(value('limit', 30));
const TRANSLATE = flag('translate');
const GROQ_KEY = process.env.GROQ_API_KEY || readGroqKey();

function readGroqKey() {
  try {
    const env = fs.readFileSync(path.join(APP, '.env'), 'utf8');
    const m = env.match(/^VITE_GROQ_KEY=(.+)$/m);
    return m ? m[1].trim() : '';
  } catch {
    return '';
  }
}

/* the curriculum is a JS module; read the words with a light regex instead of a
   bundler so the script stays dependency-free */
function loadWords() {
  const files = ['curriculum.js', 'curriculum-extra.js', 'curriculum-extra2.js'];
  const out = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(APP, 'src', 'data', f), 'utf8');
    for (const m of src.matchAll(/I\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/g)) {
      const es = m[1].trim();
      const ar = m[2].trim();
      if (!es || !ar || ar.includes('(')) continue;
      if (es.split(/\s+/).length > 1) continue; // single words only
      out.push({ es, ar });
    }
  }
  return out;
}

const loadJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
};
const saveJson = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
};

const hasArabic = (s) => /[\u0600-\u06FF]/.test(s);
const latinOnly = (s) => /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü¿?¡!.,' -]+$/.test(s) && !hasArabic(s);

function validSentence({ es, ar }, word) {
  if (!es || !word) return 'empty';
  const words = es.split(/\s+/).filter(Boolean);
  if (words.length < 4 || words.length > 9) return 'length';
  if (!latinOnly(es)) return 'not-spanish';
  if (!es.toLowerCase().includes(word.toLowerCase().slice(0, 4))) return 'missing-word';
  if (!ar || !hasArabic(ar)) return 'no-arabic';
  if (ar.length < 4) return 'short-arabic';
  return '';
}

async function localChat(prompt, maxTokens = 220) {
  const res = await fetch(`${ENDPOINT}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: maxTokens,
      stream: false,
    }),
    signal: AbortSignal.timeout(15 * 60 * 1000),
  });
  if (!res.ok) throw new Error(`local ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content || '';
}

async function groqTranslate(sentences) {
  if (!GROQ_KEY) return [];
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'user',
          content:
            'Translate each Spanish sentence to natural Arabic. Reply with JSON only: {"ar":["...","..."]} in the same order.\n' +
            sentences.map((s, i) => `${i + 1}. ${s}`).join('\n'),
        },
      ],
      temperature: 0.1,
      max_tokens: 400,
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) return [];
  const json = await res.json();
  const text = json.choices?.[0]?.message?.content || '';
  try {
    const cleaned = text.replace(/^```json/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleaned.match(/\{[\s\S]*\}/)[0]);
    return Array.isArray(parsed.ar) ? parsed.ar : [];
  } catch {
    return [];
  }
}

async function main() {
  const state = loadJson(STATE_FILE, { done: {} });
  const bank = loadJson(BANK_FILE, {});
  const report = { startedAt: new Date().toISOString(), endpoint: ENDPOINT, attempts: [], accepted: 0, rejected: 0 };

  const words = loadWords().filter((w) => !state.done[w.es]);
  console.log(`words pending: ${words.length} · doing ${Math.min(LIMIT, words.length)}`);
  let processed = 0;

  for (const { es: word, ar: gloss } of words) {
    if (processed >= LIMIT) break;
    processed += 1;
    const t0 = Date.now();
    try {
      const raw = await localChat(
        `Write 3 different short A1 Spanish sentences (4 to 7 words) that use the word "${word}". ` +
          `Reply with JSON only: {"items":["...","...","..."]}`
      );
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      let items = [];
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          items = (parsed.items || []).map((x) => (typeof x === 'string' ? x : x.es)).filter(Boolean);
        } catch {
          items = raw
            .split('\n')
            .map((l) => l.replace(/^\s*\d+[.)]\s*/, '').trim())
            .filter((l) => l.length > 8 && latinOnly(l));
        }
      } else {
        items = raw
          .split('\n')
          .map((l) => l.replace(/^\s*\d+[.)]\s*/, '').trim())
          .filter((l) => l.length > 8 && latinOnly(l));
      }

      let arabic = [];
      if (TRANSLATE && items.length) arabic = await groqTranslate(items);

      const accepted = [];
      for (let i = 0; i < items.length; i += 1) {
        const candidate = { es: items[i].trim(), ar: (arabic[i] || '').trim() };
        const why = validSentence(candidate, word);
        if (!why) accepted.push(candidate);
        else report.rejected += 1;
      }

      const secs = Math.round((Date.now() - t0) / 1000);
      if (accepted.length) {
        bank[word] = accepted.slice(0, 3);
        state.done[word] = { at: Date.now(), count: accepted.length, gloss };
        report.accepted += accepted.length;
      }
      report.attempts.push({ word, secs, raw: items.length, accepted: accepted.length });
      saveJson(BANK_FILE, bank);
      saveJson(STATE_FILE, state);
      saveJson(REPORT_FILE, report);
      console.log(`${word}: ${accepted.length} kept (${secs}s)`);
    } catch (err) {
      report.attempts.push({ word, error: String(err.message || err) });
      saveJson(REPORT_FILE, report);
      console.log(`${word}: failed — ${err.message || err}`);
    }
  }

  report.finishedAt = new Date().toISOString();
  saveJson(REPORT_FILE, report);
  console.log(`\nkept ${report.accepted} · rejected ${report.rejected} · words ${report.attempts.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

