const fs = require('fs');
const path = require('path');
const GROQ = process.env.GROQ_KEY;
const dir = __dirname;
const files = fs.readdirSync(dir).filter(f => f.endsWith('.mp3'));
(async () => {
  for (const f of files) {
    const id = f.replace('.mp3', '');
    const out = path.join(dir, 'transcripts', id + '.json');
    if (fs.existsSync(out)) continue;
    const form = new FormData();
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'verbose_json');
    form.append('language', 'es');
    form.append('timestamp_granularities[]', 'segment');
    form.append('file', new Blob([fs.readFileSync(path.join(dir, f))], { type: 'audio/mpeg' }), f);
    try {
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST', headers: { Authorization: `Bearer ${GROQ}` }, body: form,
      });
      if (!res.ok) { console.log(id, 'HTTP', res.status, (await res.text()).slice(0, 120)); continue; }
      const j = await res.json();
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, JSON.stringify({ id, duration: j.duration, text: j.text, segments: j.segments }, null, 1));
      console.log(id, '✓', (j.text || '').slice(0, 60));
    } catch (e) { console.log(id, 'ERR', e.message); }
  }
  console.log('done');
})();

