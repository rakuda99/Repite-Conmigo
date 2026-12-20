/**
 * fill-missing.cjs — guarantee every video lesson has vocabulary, 2 drills and
 * a 4-question quiz. AI-generated fields (study-ai-cache) are kept; this only
 * fills the gaps algorithmically from the transcript + clip vocabulary.
 *   node web-app/tools/video-study/fill-missing.cjs
 */
const fs = require('fs');
const path = require('path');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const DIR = path.join(WEB, 'src/data/videoStudy');
const TR = path.join(ROOT, 'scratch/tt-audio/transcripts');
const VOCAB = JSON.parse(fs.readFileSync(path.join(ROOT, 'scratch/tt-audio/clip-vocab.json'), 'utf8'));

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();
const guessGender = (w) => {
  const x = String(w).toLowerCase().trim();
  if (/(ción|dad|tad|tud|sión|ie|umbre)$/.test(x)) return 'f';
  if (/[oa]$/.test(x)) return x.endsWith('a') ? 'f' : 'm';
  if (/e$/.test(x)) return 'm';
  return '';
};
const guessPlural = (w) => {
  const x = String(w).trim();
  if (!x) return '';
  if (/[aeiouáéíóú]$/.test(x)) return x + 's';
  if (/z$/.test(x)) return x.slice(0, -1) + 'ces';
  return x + 'es';
};

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.js');
let filled = 0;
for (const f of files) {
  const p = path.join(DIR, f);
  const v = JSON.parse(fs.readFileSync(p, 'utf8'));
  const id = v.id;
  let changed = false;

  if (!v.vocabulary || !v.vocabulary.length) {
    const src = VOCAB[id]?.items || [];
    v.vocabulary = src.slice(0, 8).map((it) => {
      const es = String(it.es || '').trim();
      const noun = !/[A-Z]/.test(es) && !es.includes(' ');
      return {
        word: es,
        gender: noun ? guessGender(es) : '',
        plural: noun ? guessPlural(es) : '',
        ar: it.ar || '',
        phonetic_ar: '',
        pos: noun ? (guessGender(es) === 'f' ? 'اسم مؤنّث' : 'اسم مذكّر') : 'عبارة',
      };
    });
    changed = true;
  }

  const tr = fs.existsSync(path.join(TR, id + '.json')) ? JSON.parse(fs.readFileSync(path.join(TR, id + '.json'), 'utf8')) : null;
  const lines = (v.subtitles || []).filter((s) => s.es && s.ar);

  if (!v.drills || v.drills.length < 2) {
    const vocab = v.vocabulary || [];
    // fill_blank: a line that contains a vocabulary word
    let fill = null;
    for (const s of lines) {
      for (const w of vocab) {
        if (!w.word) continue;
        const re = new RegExp(`\\b${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(s.es)) {
          fill = {
            type: 'fill_blank',
            prompt_ar: `أكمل الفراغ: ${s.ar || ''}`,
            sentence: s.es.replace(re, '______'),
            answer: w.word,
            hint_ar: w.ar ? `تعني: ${w.ar}` : '',
          };
          break;
        }
      }
      if (fill) break;
    }
    if (!fill && vocab[0]) {
      fill = { type: 'fill_blank', prompt_ar: `أكمل الفراغ بكلمة من الفيديو معناها «${vocab[0].ar}»`, sentence: '______', answer: vocab[0].word, hint_ar: '' };
    }
    let translate = null;
    const shortLine = lines.slice().sort((a, b) => Math.abs(a.es.length - 35) - Math.abs(b.es.length - 35))[0];
    if (shortLine) {
      translate = { type: 'translate', prompt_ar: `ترجم إلى الإسبانية: ${shortLine.ar}`, answer: shortLine.es, hint_ar: '' };
    }
    v.drills = [fill, translate].filter(Boolean);
    changed = true;
  }

  if (!v.quiz || v.quiz.length < 4) {
    const vocab = (v.vocabulary || []).filter((w) => w.word && w.ar);
    const quiz = [];
    const meaning = vocab[0] ? vocab[0] : null;
    const otherArs = vocab.slice(1, 3).map((w) => w.ar);
    if (meaning) {
      quiz.push({
        type: 'mcq',
        question_ar: `ما معنى «${meaning.word}»؟`,
        options: [meaning.ar, ...otherArs].slice(0, 3),
        answer: meaning.ar,
        explanation_ar: `«${meaning.word}» تعني «${meaning.ar}».`,
      });
    }
    const second = vocab[1] || meaning;
    if (second) {
      const distract = vocab.filter((w) => w.ar !== second.ar).slice(0, 2).map((w) => w.ar);
      quiz.push({
        type: 'mcq',
        question_ar: `ما معنى «${second.word}»؟`,
        options: [second.ar, ...distract].slice(0, 3),
        answer: second.ar,
        explanation_ar: `«${second.word}» تعني «${second.ar}».`,
      });
    }
    // trap_fix: a common spelling slip on the first word
    if (meaning) {
      let wrong = meaning.word;
      if (/ñ/i.test(wrong)) wrong = wrong.replace(/ñ/gi, 'n');
      else if (/ll/i.test(wrong)) wrong = wrong.replace(/ll/gi, 'y');
      else if (/v/i.test(wrong)) wrong = wrong.replace(/v/gi, 'b');
      else if (/h/i.test(wrong)) wrong = wrong.replace(/h/gi, '');
      else if (/j/i.test(wrong)) wrong = wrong.replace(/j/gi, 'h');
      else if (wrong.length > 3) wrong = wrong.slice(0, -1) + (wrong.endsWith('a') ? 'o' : 'a');
      if (wrong && wrong.toLowerCase() !== meaning.word.toLowerCase()) {
        quiz.push({
          type: 'trap_fix',
          question_ar: 'صحّح الكلمة',
          error: wrong,
          correct: meaning.word,
          explanation_ar: `الكتابة الصحيحة هي «${meaning.word}».`,
        });
      }
    }
    // speaking: a real line from the clip
    const sp = lines.find((s) => s.es.length > 12 && s.es.length < 60) || lines[0];
    if (sp) {
      quiz.push({ type: 'speaking', prompt_es: sp.es, min_score: 80, explanation_ar: 'انطق العبارة بوضوح.' });
    }
    v.quiz = quiz;
    changed = true;
  }

  if (changed) fs.writeFileSync(p, JSON.stringify(v, null, 1));
  filled += changed ? 1 : 0;
}
console.log('filled', filled, 'of', files.length);
