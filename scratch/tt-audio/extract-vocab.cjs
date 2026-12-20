/**
 * extract-vocab.cjs — for every downloaded clip, ask Groq for an A1 vocabulary
 * list + Arabic title taken from the clip's own transcript, and store it in
 * clip-vocab.json. Cached per clip id.
 */
const fs = require('fs');
const path = require('path');

const TT = __dirname;
const WEB = path.join(TT, '..', '..', 'web-app');
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const MODEL = 'openai/gpt-oss-20b';
const OUT = path.join(TT, 'clip-vocab.json');
const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

const dir = path.join(TT, 'transcripts');
const ids = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).sort();

function promptFor(text) {
  return `You are a Spanish A1 curriculum designer for Arabic speakers. From this clip transcript, choose 6-8 simple Spanish words or short phrases that occur IN the text and matter for a beginner, and give each a short Arabic translation (Modern Standard, no diacritics). Also give a short Arabic title (3-5 words) and a short Spanish title for the clip.
Return JSON only, exactly: {"title_ar":"...","title_es":"...","items":[{"es":"...","ar":"..."}]}
Transcript:\n${text.slice(0, 1200)}`;
}

async function run() {
  for (const id of ids) {
    if (cache[id]) { console.log('cached', id); continue; }
    const t = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    let done = false;
    for (let attempt = 1; attempt <= 4 && !done; attempt += 1) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
          body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: promptFor(t.text || '') }], temperature: 0.2, max_tokens: 900 }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        const txt = (j.choices?.[0]?.message?.content || '').replace(/^```json/i, '').replace(/```$/, '').trim();
        const jj = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]);
        if (!Array.isArray(jj.items) || !jj.items.length) throw new Error('no items');
        cache[id] = { title_ar: jj.title_ar || '', title_es: jj.title_es || '', items: jj.items.filter((x) => x.es && x.ar).slice(0, 8) };
        fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
        done = true;
        console.log('ok', id, cache[id].items.length, cache[id].title_ar);
      } catch (e) {
        console.log('retry', id, attempt, String(e.message).slice(0, 60));
        await new Promise((r) => setTimeout(r, 4000 * attempt));
      }
    }
  }
  console.log('done', Object.keys(cache).length, '/', ids.length);
}
run().catch((e) => { console.error(e); process.exit(1); });
