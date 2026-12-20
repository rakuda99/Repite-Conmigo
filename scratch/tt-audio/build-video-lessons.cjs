/**
 * build-video-lessons.cjs — every downloaded clip becomes a real lesson whose
 * items are the clip's own vocabulary, with the clip as its visual review.
 * Also builds reviews for the clips that had no unit review yet.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const TT = __dirname;
const ROOT = path.resolve(TT, '..', '..');
const WEB = path.join(ROOT, 'web-app');
const OUT_VIDEOS = path.join(WEB, 'public/assets/videos');
const OUT_JSON = path.join(WEB, 'src/data/reviews');
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const FFPROBE = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe';
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const MODEL = 'openai/gpt-oss-20b';
const DUR = 39;

const read = (p) => JSON.parse(fs.readFileSync(path.join(TT, p), 'utf8'));
const mapping = read('mapping.json');
const extras = read('extras.json');
const vocab = read('clip-vocab.json');
const transl = read('translations.json');

const clips = fs.readdirSync('D:/DTikTok_Learning').filter((f) => f.endsWith('.mp4')).map((f) => ({
  id: (f.match(/\[(\d+)\]/) || [])[1],
  file: path.join('D:/DTikTok_Learning', f),
})).filter((c) => c.id);
const clipById = Object.fromEntries(clips.map((c) => [c.id, c]));
const transcripts = () => {
  const dir = path.join(TT, 'transcripts');
  return Object.fromEntries(fs.readdirSync(dir).map((f) => [f.replace('.json', ''), JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))]));
};
const tr = transcripts();
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

const orderSrc = fs.readFileSync(path.join(WEB, 'src/logic/path.js'), 'utf8');
const ORDER = [...orderSrc.match(/SYLLABUS_ORDER\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);

/* unit -> { main: clipId|null, extras: clipId[] } */
const unitClips = {};
for (const [u, c] of Object.entries(mapping)) unitClips[u] = { main: c, extras: unitClips[u]?.extras || [] };
for (const [c, u] of Object.entries(extras)) {
  unitClips[u] = unitClips[u] || { main: null, extras: [] };
  unitClips[u].extras.push(c);
}

async function translateBatch(lines) {
  const todo = [...new Set(lines)].filter((l) => !transl[l]);
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    const prompt = 'Translate each Spanish line to natural short Arabic. Reply JSON only: {"t":["..."]} same order.\n' + batch.map((l, k) => `${k + 1}. ${l}`).join('\n');
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
          body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: prompt }], temperature: 0.1, max_tokens: 1400 }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        const txt = (j.choices?.[0]?.message?.content || '').replace(/^```json/i, '').replace(/```$/, '').trim();
        const arr = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]).t || [];
        batch.forEach((l, k) => { if (arr[k]) transl[l] = arr[k]; });
        fs.writeFileSync(path.join(TT, 'translations.json'), JSON.stringify(transl, null, 1));
        break;
      } catch (e) { console.log('retry translate', attempt, String(e.message).slice(0, 50)); await new Promise((r) => setTimeout(r, 4000 * attempt)); }
    }
  }
}

function cropFor(file) {
  try {
    const w = Number(execFileSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0:nk=1', file], { encoding: 'utf8' }).trim());
    return w >= 1000 ? 'crop=1080:610:0:135' : 'crop=720:410:0:83';
  } catch { return 'crop=1080:610:0:135'; }
}

async function buildReview(clipId, unit, targetPool, name) {
  const clip = clipById[clipId];
  const t = tr[clipId];
  const segs = (t.segments || []).map((s) => ({ start: +Number(s.start).toFixed(1), end: +Number(s.end).toFixed(1), text: String(s.text || '').trim() })).filter((s) => s.text);
  if (!segs.length) { console.log('skip (no segs)', clipId); return null; }
  const words = targetPool.map(norm).filter((w) => w.length >= 3);
  const total = segs[segs.length - 1].end;
  let start = 0, best = -1;
  for (let s = 0; s <= Math.max(0, total - DUR); s += 1) {
    const score = segs.filter((x) => x.end > s && x.start < s + DUR)
      .reduce((n, x) => n + words.filter((w) => norm(x.text).includes(w)).length, 0);
    if (score > best) { best = score; start = s; }
  }
  const end = Math.min(total, start + DUR);
  const dur = +(end - start).toFixed(1);
  const inside = segs.filter((x) => x.end > start && x.start < end);
  await translateBatch(inside.map((x) => x.text));

  const mp4 = path.join(OUT_VIDEOS, `${name}.mp4`);
  execFileSync(FFMPEG, ['-y', '-ss', String(start), '-t', String(dur), '-i', clip.file,
    '-vf', `${cropFor(clip.file)},scale=720:406:flags=lanczos,pad=720:1280:0:437:color=0x0c2a23`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', mp4], { stdio: 'ignore' });
  execFileSync(FFMPEG, ['-y', '-ss', String(Math.min(dur - 1, 3)), '-i', mp4, '-frames:v', '1', path.join(OUT_VIDEOS, `${name}_poster.png`)], { stdio: 'ignore' });

  const idx = ORDER.indexOf(unit);
  const nextTitle = idx >= 0 ? null : null;
  const v = vocab[clipId] || { title_ar: '', title_es: '' };
  const review = {
    lesson_id: `clip_${clipId}`,
    video_config: { source_type: 'local', local_path: `assets/videos/${name}.mp4`, duration_sec: dur, burned_subtitles: true },
    title_es: v.title_es || 'Repaso',
    title_ar: v.title_ar || 'مراجعة',
    next_lesson_bridge_ar: 'أعد المشاهدة واستمع مرة أخرى، ثم اذهب إلى الدرس التالي.',
    subtitles: inside.map((x, i) => ({
      id: i + 1,
      start_sec: +(Math.max(0, x.start - start)).toFixed(1),
      end_sec: +(Math.min(dur, x.end - start)).toFixed(1),
      speaker: '',
      es: x.text,
      ar: transl[x.text] || '',
      target_words: targetPool.filter((w) => norm(x.text).includes(norm(w)) && norm(w).length >= 3),
    })),
  };
  fs.writeFileSync(path.join(OUT_JSON, `${name}.json`), JSON.stringify(review, null, 2));
  console.log('built review', name, dur + 's', review.subtitles.length, 'lines');
  return { name, clipId, unit, lessonJson: `${name}.json` };
}

async function main() {
  /* ---- 1. video lessons module ---- */
  const unitLessonEntries = [];
  const clipLessonMeta = []; // {unit, clipId, index, reviewName, sourceLessonIdx}
  for (const unit of ORDER) {
    const uc = unitClips[unit];
    if (!uc) continue;
    const ids = [uc.main, ...uc.extras].filter(Boolean);
    for (const clipId of ids) {
      const v = vocab[clipId];
      if (!v?.items?.length) { console.log('!! no vocab', clipId); continue; }
      const items = v.items.map((it) => ({ es: String(it.es).trim(), ar: String(it.ar).trim() })).filter((it) => it.es);
      unitLessonEntries.push({ unit, clipId, lesson: { title: `فيديو: ${v.title_ar || 'مراجعة'}`, video: clipId, items } });
    }
  }
  const byUnit = {};
  for (const e of unitLessonEntries) (byUnit[e.unit] ||= []).push(e.lesson);
  const js = `/* Auto-generated by scratch/tt-audio/build-video-lessons.cjs — do not edit by hand.\n   One lesson per downloaded clip: its words come from the clip transcript, and the\n   clip itself is attached as the lesson's visual review (lesson.video = clip id). */\n\nexport const VIDEO_LESSONS = ${JSON.stringify(byUnit, null, 2)};\n`;
  fs.writeFileSync(path.join(WEB, 'src/data/videoLessons.js'), js);
  console.log('videoLessons.js:', unitLessonEntries.length, 'lessons');

  /* ---- 2. reviews for clips without one ---- */
  const coveredByUnit = new Map(); // clip -> review name
  for (const [unit, c] of Object.entries(mapping)) {
    if (fs.existsSync(path.join(OUT_JSON, `review_${unit}.json`))) coveredByUnit.set(c, `review_${unit}`);
  }
  const reviewNameByClip = {};
  for (const [c, name] of coveredByUnit) reviewNameByClip[c] = name;

  const made = [];
  for (const clipId of Object.keys(clipById)) {
    if (reviewNameByClip[clipId]) continue;
    const unit = extras[clipId] || Object.entries(mapping).find(([, c]) => c === clipId)?.[0] || 'greetings';
    const v = vocab[clipId];
    const pool = v?.items?.map((it) => it.es) || [];
    const name = `review_v_${clipId.slice(-6)}`;
    const r = await buildReview(clipId, unit, pool, name);
    if (r) { reviewNameByClip[clipId] = name; made.push(r); }
  }

  /* ---- 3. index.js ---- */
  const names = [...new Set(Object.values(reviewNameByClip))];
  const imports = names.map((n) => `import ${n} from './${n}.json';`).join('\n');
  const obj = Object.entries(reviewNameByClip).map(([clip, n]) => `  '${clip}': ${n},`).join('\n');
  const indexJs = `${imports}\n\n/** clip id -> its review clip */\nconst BY_CLIP = {\n${obj}\n};\n\n/** lesson.video -> review object */\nexport const reviewByClip = (clipId) => BY_CLIP[String(clipId || '')] || null;\n\n/** legacy unit:lesson mapping kept for the original lessons */\nexport const reviewFor = (unitId, lessonIndex) => {\n  const bare = String(unitId || '').replace(/^plan_/, '');\n  const idx = Number(lessonIndex);\n  if (!bare || !Number.isFinite(idx)) return null;\n  return null;\n};\n\nexport default BY_CLIP;\n`;
  fs.writeFileSync(path.join(OUT_JSON, 'index.js'), indexJs);
  console.log('index.js written with', names.length, 'reviews · new ones:', made.length);

  /* report */
  fs.writeFileSync(path.join(TT, 'video-lessons-report.json'), JSON.stringify({
    lessons: unitLessonEntries.map((e) => ({ unit: e.unit, clip: e.clipId, title: e.lesson.title, items: e.lesson.items.length })),
    newReviews: made.map((m) => ({ clip: m.clipId, name: m.name })),
  }, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
