/**
 * build-study.cjs — turns every clip in D:\DTikTok_Learning into an app-ready
 * video lesson JSON (subtitles es/ar + vocabulary + drills + quiz).
 * Resumable: AI results are cached in study-ai-cache.json; translations reuse
 * scratch/tt-audio/translations.json. Re-run after adding new videos.
 *
 *   node web-app/tools/video-study/build-study.cjs
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const SRC = 'D:/DTikTok_Learning';
const TR = path.join(ROOT, 'scratch/tt-audio/transcripts');
const TRANSLATIONS = path.join(ROOT, 'scratch/tt-audio/translations.json');
const MANUAL_FIRST = path.join(ROOT, 'scratch/lesson-json-first.json');
const OUT = path.join(WEB, 'src/data/videoStudy');
const AI_CACHE = path.join(__dirname, 'study-ai-cache.json');
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const MODEL = 'openai/gpt-oss-120b';

const cacheTr = JSON.parse(fs.readFileSync(TRANSLATIONS, 'utf8'));
const aiCache = fs.existsSync(AI_CACHE) ? JSON.parse(fs.readFileSync(AI_CACHE, 'utf8')) : {};
fs.mkdirSync(OUT, { recursive: true });
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- transcripts for videos added later ---------- */
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const FFPROBE = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe';
const HOME = process.env.USERPROFILE || '';
const WHISPER_SERVER = path.join(HOME, '.unsloth/whisper.cpp/build/bin/Release/whisper-server.exe');
const WHISPER_MODEL = path.join(HOME, '.unsloth/whisper.cpp/models/ggml-base.bin');

function parseSrt(text) {
  const segs = [];
  const blocks = String(text).replace(/\r/g, '').split(/\n\n+/);
  for (const b of blocks) {
    const lines = b.split('\n');
    const ti = lines.findIndex((l) => l.includes('-->'));
    if (ti < 0) continue;
    const [a, z] = lines[ti].split('-->').map((x) => x.trim());
    const toSec = (t) => {
      const [hh, mm, rest] = t.replace(',', '.').split(':');
      return Number(hh) * 3600 + Number(mm) * 60 + Number(rest);
    };
    const body = lines.slice(ti + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (body) segs.push({ start: toSec(a), end: toSec(z), text: body });
  }
  return segs;
}

async function whisperTranscript(file, id) {
  try {
    const ping = await fetch('http://127.0.0.1:8090/').catch(() => null);
    if (!ping) {
      if (!fs.existsSync(WHISPER_SERVER) || !fs.existsSync(WHISPER_MODEL)) return null;
      spawn(WHISPER_SERVER, ['--model', WHISPER_MODEL, '--host', '127.0.0.1', '--port', '8090', '--threads', '2', '--language', 'es'], {
        detached: true, stdio: 'ignore', windowsHide: true,
      }).unref();
      await new Promise((r) => setTimeout(r, 9000));
    }
    const wav = path.join(TR, `.tmp-${id}.wav`);
    execFileSync(FFMPEG, ['-y', '-i', file, '-vn', '-ar', '16000', '-ac', '1', wav], { stdio: 'ignore' });
    const form = new FormData();
    form.append('file', new Blob([fs.readFileSync(wav)], { type: 'audio/wav' }), id + '.wav');
    form.append('response_format', 'verbose_json');
    form.append('language', 'es');
    const res = await fetch('http://127.0.0.1:8090/inference', { method: 'POST', body: form });
    fs.rmSync(wav, { force: true });
    if (!res.ok) return null;
    const j = await res.json();
    const dur = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).trim()) || 0;
    const out = { id, duration: dur, text: j.text || '', segments: (j.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })) };
    fs.writeFileSync(path.join(TR, id + '.json'), JSON.stringify(out, null, 1));
    return out;
  } catch (e) {
    console.log('whisper failed', id, String(e.message).slice(0, 80));
    return null;
  }
}

async function ensureTranscript(f, id) {
  const tp = path.join(TR, id + '.json');
  if (fs.existsSync(tp)) return JSON.parse(fs.readFileSync(tp, 'utf8'));
  const srt = path.join(SRC, f.replace(/\.mp4$/i, '') + '.srt');
  if (fs.existsSync(srt)) {
    const segments = parseSrt(fs.readFileSync(srt, 'utf8'));
    if (segments.length) {
      const last = segments[segments.length - 1];
      const out = { id, duration: last.end, text: segments.map((s) => s.text).join(' '), segments };
      fs.writeFileSync(tp, JSON.stringify(out, null, 1));
      return out;
    }
  }
  console.log('no transcript yet for', id, '→ local whisper …');
  return whisperTranscript(path.join(SRC, f), id);
}

function buildLines(segs) {
  const lines = [];
  let cur = null;
  for (const s of segs) {
    const t = String(s.text || '').trim();
    if (!t) continue;
    if (!cur) cur = { start: Number(s.start), end: Number(s.end), es: t };
    else {
      cur.end = Number(s.end);
      cur.es = `${cur.es} ${t}`;
    }
    if (/[.!?…]$/.test(cur.es.trim()) || cur.es.length > 110) {
      lines.push(cur);
      cur = null;
    }
  }
  if (cur) lines.push(cur);
  return lines.map((l) => ({ ...l, es: l.es.replace(/\s+/g, ' ').trim() })).filter((l) => l.es.length > 1);
}

async function groqJson(prompt, maxTokens = 2500) {
  let last;
  for (let attempt = 1; attempt <= 7; attempt += 1) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
        body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: prompt }], temperature: 0.2, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
      });
      if (!res.ok) { const ra = Number(res.headers.get('retry-after') || 0); throw new Error('HTTP ' + res.status + ' retry-after=' + ra); }
      const j = await res.json();
      let txt = (j.choices?.[0]?.message?.content || '').replace(/^```json/i, '').replace(/```$/, '').trim();
      const start = txt.indexOf('{');
      const end = txt.lastIndexOf('}');
      if (start < 0 || end < 0) throw new Error('no json');
      return JSON.parse(txt.slice(start, end + 1));
    } catch (e) {
      last = e;
      console.log('  retry', attempt, String(e.message).slice(0, 50));
      await new Promise((r) => setTimeout(r, Math.max(8000, (Number((String(e.message).match(/retry-after=(\d+)/) || [])[1]) || 10) * 1000) * attempt));
    }
  }
  throw last;
}

async function translateMissing(lines) {
  const todo = [...new Set(lines)].filter((l) => !cacheTr[l]);
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    const prompt = 'Translate each Spanish line to natural short Arabic (Modern Standard, no diacritics). Reply ONLY JSON: {"t":["...",...]} with exactly the same number of items in order.\n' +
      batch.map((l, k) => `${k + 1}. ${l}`).join('\n');
    try {
      const j = await groqJson(prompt, 1500);
      const arr = j.t || [];
      batch.forEach((l, k) => { if (arr[k]) cacheTr[l] = String(arr[k]).trim(); });
      fs.writeFileSync(TRANSLATIONS, JSON.stringify(cacheTr, null, 1));
    } catch (e) {
      console.log('translate failed', String(e.message).slice(0, 60));
    }
  }
}

function aiPrompt(text) {
  return `You are a Spanish teacher for Arabic speakers (A1-A2). From this short Spanish clip transcript, create study material.
Return ONLY valid JSON (no markdown) exactly in this shape:
{"title_ar":"3-5 Arabic words","title_es":"3-6 Spanish words","vocabulary":[{"word":"hola","gender":"","plural":"","ar":"مرحبا","phonetic_ar":"أولا","pos":"عبارة"}],"drills":[{"type":"fill_blank","prompt_ar":"أكمل الفراغ: ...","sentence":"El café está ______.","answer":"caliente","hint_ar":"..."},{"type":"translate","prompt_ar":"ترجم إلى الإسبانية: ...","answer":"...","hint_ar":"..."}],"quiz":[{"type":"mcq","question_ar":"...","options":["...","...","..."],"answer":"...","explanation_ar":"..."},{"type":"mcq","question_ar":"...","options":["...","...","..."],"answer":"...","explanation_ar":"..."},{"type":"trap_fix","question_ar":"صحّح الجملة","error":"...","correct":"...","explanation_ar":"..."},{"type":"speaking","prompt_es":"...","min_score":80,"explanation_ar":"..."}]}
Rules:
- vocabulary: 6-8 core words/phrases that appear in the transcript. For nouns set gender "m"/"f" and plural; others use "". phonetic_ar = simple Arabic pronunciation guide. pos in Arabic (اسم مذكّر / اسم مؤنّث / فعل / صفة / عبارة).
- drills: exactly 2 (one fill_blank with the sentence containing ______, one translate). Use ONLY words from the clip.
- quiz: exactly 4 items: two mcq (3 options each, answer must be one option), one trap_fix (error/correct), one speaking (min_score 80). Base everything strictly on the transcript/lesson content.
- answer/explanation in Arabic; Spanish in Spanish. Keep everything short.
TRANSCRIPT:
${text.slice(0, 1400)}`;
}

function targets(es, vocab) {
  const n = norm(es);
  return vocab
    .map((v) => String(v.word || '').trim())
    .filter((w) => w.length >= 3 && n.includes(norm(w)));
}

(async () => {
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.mp4')).sort();
  const manual = fs.existsSync(MANUAL_FIRST) ? JSON.parse(fs.readFileSync(MANUAL_FIRST, 'utf8')) : null;
  const manualId = manual ? (String(manual.local_path).match(/\[(\d+)\]/) || [])[1] : null;
  let made = 0;
  for (const f of files) {
    const id = (f.match(/\[(\d+)\]/) || [])[1];
    if (!id) continue;
    const tr = await ensureTranscript(f, id);
    if (!tr) { console.log('skip (no transcript)', id); continue; }
    const dur = Math.round(Number(tr.duration) || 0);

    let lines = buildLines(tr.segments || []);
    let subtitles;
    let vocabulary;
    let drills;
    let sentences = null;
    let titleEs;
    let titleAr;

    if (manual && id === manualId) {
      titleEs = manual.title_es;
      titleAr = manual.title_ar;
      subtitles = manual.subtitles.map((s) => ({ start_sec: s.start_sec, end_sec: s.end_sec, es: s.es, ar: s.ar, target_words: s.target_words || [] }));
      vocabulary = manual.vocabulary.map((v) => ({ word: v.word, gender: v.gender || '', plural: v.plural || '', ar: v.ar, phonetic_ar: v.phonetic_ar || '', pos: v.pos || '' }));
      drills = manual.drills;
      sentences = manual.sentences;
      await translateMissing(subtitles.map((s) => s.es));
    } else {
      await translateMissing(lines.map((l) => l.es));
      subtitles = lines.map((l) => ({ start_sec: +l.start.toFixed(1), end_sec: +l.end.toFixed(1), es: l.es, ar: cacheTr[l.es] || '' }));
    }

    if (!aiCache[id]) {
      try {
        const ai = await groqJson(aiPrompt(tr.text || ''), 2200);
        if (ai && ai.vocabulary && ai.drills && ai.quiz) {
          aiCache[id] = ai;
          fs.writeFileSync(AI_CACHE, JSON.stringify(aiCache, null, 1));
          console.log('ai ok', id);
        } else console.log('ai bad', id);
      } catch (e) {
        console.log('ai failed', id, String(e.message).slice(0, 80));
      }
    }
    const ai = aiCache[id];
    if (ai) {
      titleEs = titleEs || ai.title_es || subtitles[0]?.es || 'Vídeo en español';
      titleAr = titleAr || ai.title_ar || 'فيديو بالإسبانية';
      vocabulary = vocabulary || ai.vocabulary;
      drills = drills || ai.drills;
    }
    if (!titleEs) titleEs = subtitles[0]?.es || 'Vídeo en español';
    if (!titleAr) titleAr = 'فيديو بالإسبانية';
    if (!vocabulary) vocabulary = [];
    if (!drills) drills = [];
    subtitles = subtitles.map((s) => ({ ...s, target_words: targets(s.es, vocabulary) }));

    const study = {
      id,
      title_es: titleEs,
      title_ar: titleAr,
      local_path: `assets/videos/tiktok/${id}.mp4`,
      duration_sec: dur,
      source_file: f,
      subtitles,
      vocabulary,
      sentences: sentences || subtitles.map((s) => ({ start_sec: s.start_sec, end_sec: s.end_sec, es: s.es, ar: s.ar })),
      drills,
      quiz: ai?.quiz || [],
    };
    fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify(study, null, 1));
    made += 1;
    console.log('built', id, dur + 's', subtitles.length, 'lines', vocabulary.length, 'words', (study.quiz || []).length, 'quiz');
  }
  console.log('done:', made, 'study lessons');
})();



