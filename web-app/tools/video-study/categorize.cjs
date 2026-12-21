/**
 * categorize.cjs — assigns a topic category to every video lesson
 * (keyword scoring over title + vocabulary + sentences + transcript).
 *   node web-app/tools/video-study/categorize.cjs
 */
const fs = require('fs');
const path = require('path');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const DIR = path.join(WEB, 'src/data/videoStudy');
const TR = path.join(ROOT, 'scratch/tt-audio/transcripts');

const CATS = [
  { id: 'greetings', ar: 'تحيات وتعريف', kw: ['تحية', 'تحيات', 'تعريف', 'صباح الخير', 'مساء الخير', 'اسمي', 'تشرفنا', 'مرحبا', 'hola', 'buenos días', 'buenas tardes', 'buenas noches', 'me llamo', 'mucho gusto', 'presentarse'] },
  { id: 'politeness', ar: 'مجاملات وتعامُل', kw: ['شكرًا', 'شكرا', 'من فضلك', 'عفوًا', 'عفوا', 'آسف', 'المعذرة', 'أدب', 'مجاملة', 'gracias', 'por favor', 'disculpe', 'perdón', 'de nada', 'amable'] },
  { id: 'food', ar: 'طعام ومشروب', kw: ['طعام', 'الأكل', 'عشاء', 'فطور', 'غداء', 'قهوة', 'ماء', 'بيتزا', 'شطيرة', 'دجاج', 'لحم', 'جبن', 'ليموناضة', 'تاكو', 'شوربة', 'معكرونة', 'بروكلي', 'خبز', 'مطعم', 'مقهى', 'comer', 'cenar', 'café', 'agua', 'pizza', 'pollo', 'carne', 'queso', 'restaurante', 'taco', 'sopa', 'sándwich', 'limonada', 'bebida', 'hamburguesa', 'helado'] },
  { id: 'health', ar: 'صحة وجسم', kw: ['طبيب', 'مريض', 'ألم', 'يؤلم', 'رأس', 'بطن', 'يد', 'قدم', 'ذراع', 'أسنان', 'صيدلية', 'دواء', 'médico', 'doctor', 'enfermo', 'duele', 'dolor', 'cabeza', 'estómago', 'mano', 'pie', 'diente', 'farmacia', 'enfermera'] },
  { id: 'clothes', ar: 'ملابس وتسوق', kw: ['ملابس', 'قميص', 'حذاء', 'فستان', 'بنطال', 'معطف', 'قبعة', 'وشاح', 'سعر', 'متجر', 'تسوق', 'مقاس', 'شراء', 'ropa', 'zapato', 'vestido', 'pantalón', 'abrigo', 'gorro', 'bufanda', 'precio', 'tienda', 'comprar', 'talla', 'chaqueta'] },
  { id: 'travel', ar: 'سفر ومواصلات', kw: ['سفر', 'رحلة', 'مطار', 'تاكسي', 'قطار', 'حافلة', 'مترو', 'فندق', 'حجز', 'تذكرة', 'جواز', 'طائرة', 'مدينة', 'hotel', 'taxi', 'tren', 'autobús', 'metro', 'vuelo', 'pasaporte', 'viaje', 'aeropuerto', 'museo', 'estación', 'reserva'] },
  { id: 'home', ar: 'منزل وعائلة', kw: ['بيت', 'منزل', 'غرفة', 'مطبخ', 'حمام', 'باب', 'نافذة', 'طاولة', 'كرسي', 'سرير', 'الأم', 'الأب', 'عائلة', 'جدة', 'جد', 'طفل', 'casa', 'habitación', 'cocina', 'baño', 'puerta', 'ventana', 'mesa', 'silla', 'cama', 'madre', 'padre', 'hermano', 'hermana', 'familia', 'abuela', 'abuelo', 'niño', 'bebé'] },
  { id: 'routine', ar: 'روتين يومي', kw: ['استيقظ', 'يستيقظ', 'الصباح', 'نوم', 'ينام', 'يغسل', 'فرشاة', 'روتين', 'despertar', 'despierta', 'dormir', 'lavar', 'duchar', 'rutina'] },
  { id: 'time', ar: 'وقت وأرقام', kw: ['ساعة', 'وقت', 'دقيقة', 'يوم', 'أسبوع', 'شهر', 'سنة', 'أرقام', 'واحد', 'اثنان', 'ثلاثة', 'عشرة', 'hora', 'tiempo', 'minuto', 'semana', 'número', 'uno', 'dos', 'diez', 'lunes', 'martes', 'viernes'] },
  { id: 'work', ar: 'عمل ودراسة', kw: ['عمل', 'وظيفة', 'مكتب', 'مدير', 'شركة', 'مدرسة', 'جامعة', 'امتحان', 'واجب', 'معلم', 'طالب', 'trabajo', 'trabajar', 'oficina', 'jefe', 'escuela', 'universidad', 'examen', 'tarea', 'profesor', 'estudiante'] },
  { id: 'weather', ar: 'طقس وطبيعة', kw: ['طقس', 'برد', 'حار', 'مطر', 'ثلج', 'شمس', 'ريح', 'صيف', 'شتاء', 'clima', 'frío', 'calor', 'llover', 'nieve', 'sol', 'viento', 'invierno', 'verano'] },
  { id: 'animals', ar: 'حيوانات', kw: ['كلب', 'قطة', 'طائر', 'سمك', 'حصان', 'حيوان', 'perro', 'gato', 'pájaro', 'pez', 'caballo', 'animal'] },
  { id: 'feelings', ar: 'مشاعر وقصص', kw: ['سعيد', 'حزين', 'غاضب', 'خائف', 'يحب', 'حب', 'مشاعر', 'لا يستسلم', 'shrek', 'feliz', 'triste', 'enfadado', 'miedo', 'amor', 'sueño', 'miedo', 'rendirse'] },
  { id: 'other', ar: 'حوارات متنوعة', kw: [] },
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652]/g, '').replace(/[¿?¡!.,;:"'()،؛]/g, ' ').replace(/\s+/g, ' ').trim();

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.js');
const counts = {};
for (const f of files) {
  const p = path.join(DIR, f);
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  const trPath = path.join(TR, j.id + '.json');
  const transcript = fs.existsSync(trPath) ? JSON.parse(fs.readFileSync(trPath, 'utf8')).text || '' : '';
  const title = `${j.title_ar || ''} ${j.title_es || ''}`;
  const vocab = (j.vocabulary || []).map((v) => `${v.word || ''} ${v.ar || ''}`).join(' ');
  const lines = (j.subtitles || []).map((s) => `${s.es || ''} ${s.ar || ''}`).join(' ');
  const textTitle = norm(title);
  const textVocab = norm(vocab);
  const textLines = norm(lines + ' ' + transcript);

  let best = { id: 'other', ar: 'حوارات متنوعة', score: 0 };
  for (const c of CATS) {
    if (!c.kw.length) continue;
    let score = 0;
    for (const k of c.kw) {
      const nk = norm(k);
      if (!nk) continue;
      if (textTitle.includes(nk)) score += 3;
      if (textVocab.includes(nk)) score += 2;
      if (textLines.includes(nk)) score += 1;
    }
    if (score > best.score) best = { id: c.id, ar: c.ar, score };
  }
  j.category = best.id;
  j.category_ar = best.ar;
  fs.writeFileSync(p, JSON.stringify(j, null, 1));
  counts[best.id] = (counts[best.id] || 0) + 1;
}
console.log('categorized', files.length, counts);
