const fs=require('fs');
const src=JSON.parse(fs.readFileSync('transcripts/7710295362967276814.json','utf8'));
const START=5.0, DUR=39.0;
const tr = {
 '¡Limonada! ¡Limonada fría!':'ليمونادة! ليمونادة باردة!',
 'Hola. Una limonada, por favor.':'مرحبًا. ليمونادة، من فضلك.',
 '¡Sí! ¡Gracias, señor!':'نعم! شكرًا يا سيدي!',
 '¡Buenos días! Dos limonadas, por favor.':'صباح الخير! ليمونادتان، من فضلك.',
 '¡Claro, señor!':'طبعًا يا سيدي!',
 '¡Toda la limonada, por favor!':'الليمونادة كلّها، من فضلك!',
 '¡Claro, abuela!':'طبعًا يا جدّتي!',
 '¡Uno, dos, tres, diez!':'واحد، اثنان، ثلاثة، عشرة!',
 '¡Papá! ¡Para ti!':'بابا! هذا لك!',
 '¿Para mí?':'لي؟',
};
const words = ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias'];
const subs = [];
src.segments.forEach((s) => {
  const a = s.start - START, b = Math.min(DUR, s.end - START);
  if (a < 0 || a >= DUR) return;
  const es = s.text.trim();
  const ar = tr[es] || es;
  const tw = words.filter((w) => es.toLowerCase().includes(w));
  subs.push({ id: subs.length + 1, start_sec: +a.toFixed(1), end_sec: +b.toFixed(1), speaker: '', es, ar, target_words: tw });
});
const review = {
  lesson_id: 'lesson_01',
  video_config: { source_type: 'local', local_path: 'assets/videos/lesson_01_review.mp4', duration_sec: DUR, burned_subtitles: true },
  title_es: 'Una limonada, por favor',
  title_ar: 'ليمونادة، من فضلك',
  next_lesson_bridge_ar: 'الدرس القادم: التعريف بالنفس — كيف تقول اسمك وتسأل غيرك (me llamo · ¿cómo estás? · mucho gusto).',
  subtitles: subs,
};
fs.writeFileSync('D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/reviews/lesson_01.json', JSON.stringify(review, null, 2));
console.log('subs', subs.length, 'first', subs[0]);
