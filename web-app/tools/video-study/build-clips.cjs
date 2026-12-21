/**
 * build-clips.cjs — adds the new TikTok clips (full 9:16 frame, no cropping, the
 * original burned-in subtitles stay) as video lessons next to the 36 study-app
 * recordings. For each clip without a lesson JSON it:
 *   1. transcribes with the local whisper-server (if no transcript exists)
 *   2. copies the original mp4 to public/assets/videos/clips/<id>.mp4
 *   3. asks Groq for vocabulary, 2 drills, 4 quiz items (arabic) from the transcript
 * Resumable: transcripts + files + clips-ai-cache.json + existing JSONs are reused.
 *
 *   node web-app/tools/video-study/build-clips.cjs
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const SRC = 'D:/DTikTok_Learning';
const TR = path.join(ROOT, 'scratch/tt-audio/transcripts');
const TR_CACHE = path.join(ROOT, 'scratch/tt-audio/translations.json');
const OUT = path.join(WEB, 'src/data/videoStudy');
const CLIPS = path.join(WEB, 'public/assets/videos/clips');
const AI_CACHE = path.join(__dirname, 'clips-ai-cache.json');
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const FFPROBE = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe';
const HOME = process.env.USERPROFILE || '';
const WHISPER_SERVER = path.join(HOME, '.unsloth/whisper.cpp/build/bin/Release/whisper-server.exe');
const WHISPER_MODEL = path.join(HOME, '.unsloth/whisper.cpp/models/ggml-base.bin');
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const MODEL = process.env.CLIPS_MODEL || 'qwen/qwen3.8-27b';
const cacheTr = fs.existsSync(TR_CACHE) ? JSON.parse(fs.readFileSync(TR_CACHE, 'utf8')) : {};
const aiCache = fs.existsSync(AI_CACHE) ? JSON.parse(fs.readFileSync(AI_CACHE, 'utf8')) : {};
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(CLIPS, { recursive: true });

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

async function ensureWhisper() {
  const ping = await fetch('http://127.0.0.1:8090/').catch(() => null);
  if (ping) return true;
  if (!fs.existsSync(WHISPER_SERVER) || !fs.existsSync(WHISPER_MODEL)) return false;
  spawn(WHISPER_SERVER, ['--model', WHISPER_MODEL, '--host', '127.0.0.1', '--port', '8090', '--threads', '2', '--language', 'es'], {
    detached: true, stdio: 'ignore', windowsHide: true,
  }).unref();
  await new Promise((r) => setTimeout(r, 9000));
  return true;
}

async function transcribe(file, id) {
  const wav = path.join(TR, `.tmp-${id}.wav`);
  execFileSync(FFMPEG, ['-y', '-i', file, '-vn', '-ar', '16000', '-ac', '1', wav], { stdio: 'ignore' });
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(wav)], { type: 'audio/wav' }), id + '.wav');
  form.append('response_format', 'verbose_json');
  form.append('language', 'es');
  const res = await fetch('http://127.0.0.1:8090/inference', { method: 'POST', body: form });
  fs.rmSync(wav, { force: true });
  if (!res.ok) throw new Error('whisper ' + res.status);
  const j = await res.json();
  const dur = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).trim()) || 0;
  const out = { id, duration: dur, text: j.text || '', segments: (j.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })) };
  fs.writeFileSync(path.join(TR, id + '.json'), JSON.stringify(out, null, 1));
  return out;
}

function buildLines(segs, max = 90) {
  const lines = [];
  let cur = null;
  for (const s of segs) {
    const t = String(s.text || '').trim();
    if (!t) continue;
    if (!cur) cur = { start: Number(s.start), end: Number(s.end), es: t };
    else { cur.end = Number(s.end); cur.es = `${cur.es} ${t}`; }
    if (/[.!?…]$/.test(cur.es.trim()) || cur.es.length > max) { lines.push(cur); cur = null; }
  }
  if (cur) lines.push(cur);
  return lines.map((l) => ({ ...l, es: l.es.replace(/\s+/g, ' ').trim() })).filter((l) => l.es.length > 1);
}

async function groqJson(prompt, maxTokens = 4000) {
  let last;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
        body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: prompt }], temperature: 0.2, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
      });
      if (!res.ok) {
        const ra = Number(res.headers.get('retry-after') || 10);
        throw new Error('HTTP ' + res.status + ' wait ' + ra);
      }
      const j = await res.json();
      return JSON.parse(j.choices[0].message.content);
    } catch (e) {
      last = e;
      const wait = Math.max(8000, (Number((String(e.message).match(/wait (\d+)/) || [])[1]) || 10) * 1000);
      console.log('  retry', attempt, String(e.message).slice(0, 60));
      await new Promise((r) => setTimeout(r, Math.min(wait, 45) * 1000 * Math.min(attempt, 2)));
    }
  }
  throw last;
}

async function translateMissing(lines) {
  const todo = [...new Set(lines)].filter((l) => !cacheTr[l]);
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    try {
      const j = await groqJson('Translate each Spanish line to natural short Arabic (no diacritics). Reply JSON: {"t":["...",...]} with exactly ' + batch.length + ' items in the same order.\n' + batch.map((l, k) => `${k + 1}. ${l}`).join('\n'), 1500);
      (j.t || []).forEach((v, k) => { if (v) cacheTr[batch[k]] = String(v).trim(); });
      fs.writeFileSync(TR_CACHE, JSON.stringify(cacheTr, null, 1));
    } catch (e) { console.log('translate failed', String(e.message).slice(0, 60)); }
  }
}

const lessonPrompt = (clips) => `You are a Spanish teacher for Arabic speakers. For each short Spanish-learning clip transcript below return study material.
Return ONLY JSON: {"clips":[{"id":"...","title_ar":"3-5 Arabic words","title_es":"3-6 Spanish words","vocabulary":[{"word":"...","gender":"m|f|","plural":"...","ar":"...","phonetic_ar":"...","pos":"اسم مذكّر|اسم مؤنّث|فعل|صفة|عبارة"}],"drills":[{"type":"fill_blank","prompt_ar":"أكمل الفراغ: ...","sentence":"... ______ ...","answer":"...","hint_ar":"..."},{"type":"translate","prompt_ar":"ترجم إلى الإسبانية: ...","answer":"...","hint_ar":"..."}],"quiz":[{"type":"mcq","question_ar":"...","options":["...","...","..."],"answer":"...","explanation_ar":"..."},{"type":"mcq","question_ar":"...","options":["...","...","..."],"answer":"...","explanation_ar":"..."},{"type":"trap_fix","question_ar":"صحّح الجملة","error":"...","correct":"...","explanation_ar":"..."},{"type":"speaking","prompt_es":"...","min_score":80,"explanation_ar":"..."}]}]}
Rules: vocabulary 5-7 words/phrases that appear in the transcript; for nouns set gender m/f and plural; phonetic_ar is a simple Arabic pronunciation guide; pos in Arabic. drills exactly 2 (one fill_blank with "______", one translate) using only the clip. quiz exactly 4 (2 mcq, 1 trap_fix, 1 speaking min_score 80) based on the clip. answer/explanation in Arabic, Spanish in Spanish, short.
CLIPS:
${clips.map((c) => `[id=${c.id}] ${c.text}`).join('\n')}`;

(async () => {
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.mp4')).sort();
  const known = new Set(fs.readdirSync(OUT).filter((f) => f.endsWith('.json') && f !== 'index.js').map((f) => f.replace('.json', '')));
  const clips = [];
  for (const f of files) {
    const id = (f.match(/\[(\d+)\]/) || [])[1];
    if (!id || known.has(id)) continue;
    clips.push({ id, file: path.join(SRC, f), file_name: f });
  }
  console.log('new clips:', clips.length);
  if (!clips.length) return;

  if (!(await ensureWhisper())) { console.log('whisper server/model missing'); return; }

  /* 1. transcripts + copy the original video (no crop, no resize) */
  for (const c of clips) {
    const tp = path.join(TR, c.id + '.json');
    if (!fs.existsSync(tp)) {
      try {
        await transcribe(c.file, c.id);
        console.log('transcribed', c.id);
      } catch (e) { console.log('transcribe failed', c.id, String(e.message).slice(0, 60)); }
    }
    const out = path.join(CLIPS, c.id + '.mp4');
    if (!fs.existsSync(out)) fs.copyFileSync(c.file, out);
  }

  /* 2. AI content, one clip per call (small JSON mode output is far more reliable) */
  const NO_AI = process.argv.includes('--no-ai');
  const needAI = clips.filter((c) => {
    const jp = path.join(OUT, c.id + '.json');
    if (!fs.existsSync(jp)) return true;
    const jj = JSON.parse(fs.readFileSync(jp, 'utf8'));
    return !(jj.quiz || []).length || !(jj.vocabulary || []).length;
  });
  let doneAI = 0;
  for (const c of (NO_AI ? [] : needAI)) {
    const text = JSON.parse(fs.readFileSync(path.join(TR, c.id + '.json'), 'utf8')).text.slice(0, 800);
    try {
      const j = await groqJson(lessonPrompt([{ id: c.id, text }]), 1500);
      const it = (j.clips || []).find((x) => x && x.id) || (j.clips || [])[0] || (j.vocabulary ? j : null);
      if (it && it.vocabulary) {
        aiCache[c.id] = { ...it, id: c.id };
        fs.writeFileSync(AI_CACHE, JSON.stringify(aiCache, null, 1));
        doneAI += 1;
        console.log('ai', doneAI, '/', needAI.length, c.id);
      } else {
        console.log('ai empty', c.id);
      }
    } catch (e) { console.log('ai failed', c.id, String(e.message).slice(0, 60)); }
    await new Promise((r) => setTimeout(r, 1500));
  }

  /* 3. write the study JSONs */
  for (const c of clips) {
    const tp = path.join(TR, c.id + '.json');
    if (!fs.existsSync(tp)) continue;
    const tr = JSON.parse(fs.readFileSync(tp, 'utf8'));
    const lines = buildLines(tr.segments || []);
    await translateMissing(lines.map((l) => l.es));
    let subtitles = lines.map((l) => ({ start_sec: +l.start.toFixed(1), end_sec: +l.end.toFixed(1), es: l.es, ar: cacheTr[l.es] || '' }));
    const ai = aiCache[c.id] || {};
    const vocab = (ai.vocabulary || []).map((v) => ({ word: v.word, gender: v.gender || '', plural: v.plural || '', ar: v.ar || '', phonetic_ar: v.phonetic_ar || '', pos: v.pos || '' }));
    const study = {
      id: c.id,
      title_es: ai.title_es || (subtitles[0]?.es || 'Vídeo en español'),
      title_ar: ai.title_ar || 'فيديو بالإسبانية',
      local_path: `assets/videos/clips/${c.id}.mp4`,
      duration_sec: Math.round(Number(tr.duration) || 0),
      source_file: c.file_name,
      portrait: true,
      hide_caption: true,
      subtitles: subtitles.map((s) => ({ ...s, target_words: vocab.map((v) => String(v.word || '').trim()).filter((w) => w.length >= 3 && norm(s.es).includes(norm(w))) })),
      vocabulary: vocab,
      sentences: subtitles,
      drills: ai.drills || [],
      quiz: ai.quiz || [],
    };
    fs.writeFileSync(path.join(OUT, c.id + '.json'), JSON.stringify(study, null, 1));
    console.log('built', c.id, study.duration_sec + 's', subtitles.length, 'lines', (study.quiz || []).length, 'quiz');
  }
  console.log('done');
})();



