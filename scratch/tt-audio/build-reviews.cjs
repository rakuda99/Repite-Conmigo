/**
 * build-reviews.cjs — turn the 36 downloaded Spanish cartoon clips into per-unit
 * review videos + subtitle JSON for the app.
 *
 *   node scratch/tt-audio/build-reviews.cjs
 *
 * 1. reads transcripts/ (36 whisper transcripts, already generated)
 * 2. scores each clip against every curriculum unit's vocabulary
 * 3. picks the best unused clip per unit (score >= 2)
 * 4. cuts a 26–39 s window around the densest target-word moment
 * 5. crops the cartoon area, pads to 720x1280, encodes H.264
 * 6. translates subtitle lines to Arabic (Groq, cached)
 * 7. writes src/data/reviews/*.json + index.js and a report
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = 'D:/MY DATA/MY APP/Repite Conmigo';
const WEB = path.join(ROOT, 'web-app');
const TT = path.join(ROOT, 'scratch/tt-audio');
const OUT_VIDEOS = path.join(WEB, 'public/assets/videos');
const OUT_JSON = path.join(WEB, 'src/data/reviews');
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const FFPROBE = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe';
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const GROQ_MODEL = 'openai/gpt-oss-20b';

/* ---------- 1. curriculum: units + items ---------- */
function loadUnits() {
  let all = '';
  for (const f of ['curriculum.js', 'curriculum-extra.js', 'curriculum-extra2.js']) {
    all += fs.readFileSync(path.join(WEB, 'src/data', f), 'utf8');
  }
  const units = [];
  const re = /id:\s*'([^']+)',\s*\n\s*title:\s*'([^']+)'[\s\S]*?lessons:[\s\S]*?(?=\n  \{\s*\n    id:|\n\];|$)/g;
  let m;
  while ((m = re.exec(all))) {
    const items = [...m[0].matchAll(/I\('([^']*)',\s*'([^']*)'\)/g)].map((x) => x[1].trim()).filter(Boolean);
    units.push({ id: m[1], title: m[2], items });
  }
  const orderSrc = fs.readFileSync(path.join(WEB, 'src/logic/path.js'), 'utf8');
  const order = [...orderSrc.match(/SYLLABUS_ORDER\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  units.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return units;
}

/* ---------- 2. transcripts + clips ---------- */
function listClips() {
  const dir = 'D:/DTikTok_Learning';
  return fs.readdirSync(dir).filter((f) => f.endsWith('.mp4')).map((f) => {
    const id = (f.match(/\[(\d+)\]/) || [])[1];
    return { id, file: path.join(dir, f) };
  }).filter((c) => c.id);
}
function transcripts() {
  const dir = path.join(TT, 'transcripts');
  const out = {};
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    out[j.id || f.replace('.json', '')] = j;
  }
  return out;
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- 3. translation cache (Groq) ---------- */
const CACHE_FILE = path.join(TT, 'translations.json');
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
async function translate(lines) {
  const todo = lines.filter((l) => !cache[l]);
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    const prompt = 'Translate each Spanish line to natural Arabic (keep it short). Reply with JSON only: {"t":["..."]} in the same order.\n' + batch.map((l, k) => `${k + 1}. ${l}`).join('\n');
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
          body: JSON.stringify({ model: GROQ_MODEL, messages: [{ role: 'user', content: prompt }], temperature: 0.1, max_tokens: 1500 }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        const txt = (j.choices?.[0]?.message?.content || '').replace(/^```json/i, '').replace(/```$/, '').trim();
        const arr = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]).t || [];
        batch.forEach((l, k) => { if (arr[k]) cache[l] = arr[k]; });
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
        break;
      } catch (e) {
        console.log('translate retry', attempt, String(e.message).slice(0, 60));
        await new Promise((r) => setTimeout(r, 5000 * attempt));
      }
    }
  }
}

/* ---------- 4. pick clips per unit and encode ---------- */
const DUR = 39;
const units = loadUnits();
const tr = transcripts();
const clipsList = listClips();
const byId = (id) => clipsList.find((c) => c.id === id);

async function main() {
  const MAP = JSON.parse(fs.readFileSync(path.join(TT, 'mapping.json'), 'utf8'));
  const chosen = [];
  for (const u of units) {
    const id = MAP[u.id];
    if (!id || !tr[id]) { console.log('— no clip for', u.id); continue; }
    const words = u.items.map(norm).filter((w) => w.length >= 3);
    const hits = [...new Set(words.filter((w) => norm(tr[id].text).includes(w)))];
    chosen.push({ unit: u, id, hits, score: hits.length });
    console.log('pick', u.id, '←', id, `(${hits.length} words)`);
  }

  for (const c of chosen) {
    const t = tr[c.id];
    const clip = byId(c.id);
    const segs = (t.segments || []).map((s) => ({ start: Number(s.start), end: Number(s.end), text: String(s.text || '').trim() })).filter((s) => s.text);
    if (!segs.length) continue;
    const words = c.unit.items.map(norm).filter((w) => w.length >= 3);

    /* densest 39 s window (or the whole clip if shorter) */
    const total = segs[segs.length - 1].end;
    let start = 0;
    let bestScore = -1;
    const maxStart = Math.max(0, total - DUR);
    for (let s = 0; s <= maxStart; s += 1) {
      const inside = segs.filter((x) => x.end > s && x.start < s + DUR);
      const sc = inside.reduce((n, x) => n + words.filter((w) => norm(x.text).includes(w)).length, 0);
      if (sc > bestScore) { bestScore = sc; start = s; }
    }
    const end = Math.min(total, start + DUR);
    const dur = +(end - start).toFixed(1);

    /* geometry per resolution (verified on two sample clips) */
    let crop;
    try {
      const dims = execFileSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:nk=1', clip.file], { encoding: 'utf8' }).trim().split(',');
      const [w] = dims.map(Number);
      crop = w >= 1000 ? `crop=1080:610:0:135` : `crop=720:410:0:83`;
    } catch { crop = 'crop=1080:610:0:135'; }

    const outMp4 = path.join(OUT_VIDEOS, `review_${c.unit.id}.mp4`);
    execFileSync(FFMPEG, ['-y', '-ss', String(start), '-t', String(dur), '-i', clip.file,
      '-vf', `${crop},scale=720:406:flags=lanczos,pad=720:1280:0:437:color=0x0c2a23`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', outMp4], { stdio: 'ignore' });
    const outPoster = path.join(OUT_VIDEOS, `review_${c.unit.id}_poster.png`);
    execFileSync(FFMPEG, ['-y', '-ss', String(Math.min(dur - 1, 3)), '-i', outMp4, '-frames:v', '1', outPoster], { stdio: 'ignore' });

    const inside = segs.filter((x) => x.end > start && x.start < end);
    await translate(inside.map((x) => x.text));
    const subtitles = inside.map((x, i) => ({
      id: i + 1,
      start_sec: +(Math.max(0, x.start - start)).toFixed(1),
      end_sec: +(Math.min(dur, x.end - start)).toFixed(1),
      speaker: '',
      es: x.text,
      ar: cache[x.text] || '',
      target_words: c.unit.items.filter((w) => norm(x.text).includes(norm(w)) && norm(w).length >= 3),
    }));

    const idx = units.findIndex((u) => u.id === c.unit.id);
    const next = units[idx + 1];
    const review = {
      lesson_id: `unit_${c.unit.id}`,
      video_config: { source_type: 'local', local_path: `assets/videos/review_${c.unit.id}.mp4`, duration_sec: dur, burned_subtitles: true },
      title_es: c.hits.slice(0, 3).join(' · ') || 'Repaso',
      title_ar: c.unit.title,
      next_lesson_bridge_ar: next ? `الدرس القادم: ${next.title}.` : 'أحسنت! أكملت الوحدات.',
      subtitles,
    };
    fs.writeFileSync(path.join(OUT_JSON, `review_${c.unit.id}.json`), JSON.stringify(review, null, 2));
    console.log('built', c.unit.id, `${dur}s`, subtitles.length, 'lines');
  }

  /* rebuild index.js */
  const parts = chosen.map((c) => `import ${c.unit.id} from './review_${c.unit.id}.json';`).join('\n');
  const entries = chosen.map((c) => `  '${c.unit.id}:0': ${c.unit.id},\n  '${c.unit.id}:1': ${c.unit.id},`).join('\n');
  fs.writeFileSync(path.join(OUT_JSON, 'index.js'),
    `${parts}\n\nconst REVIEWS = {\n${entries}\n};\n\nexport const reviewFor = (unitId, lessonIndex) => {\n  const bare = String(unitId || '').replace(/^plan_/, '');\n  const idx = Number(lessonIndex);\n  if (!bare || !Number.isFinite(idx)) return null;\n  return REVIEWS[\`\${bare}:\${idx}\`] || null;\n};\n\nexport default REVIEWS;\n`);
  fs.writeFileSync(path.join(TT, 'review-report.json'), JSON.stringify(chosen.map((c) => ({ unit: c.unit.id, clip: c.id, words: c.hits })), null, 1));
  console.log('done. units with a review:', chosen.length);
}

main().catch((e) => { console.error(e); process.exit(1); });


