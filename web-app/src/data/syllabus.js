/* =========================================================================
   syllabus.js — the study plan (A1 → A2).
   This is *metadata*, not content: an ordering of themes, one learning
   objective per unit and one micro grammar lesson. All vocabulary and
   sentences still come from the learner's existing decks.
   ========================================================================= */

export const LEVELS = [
  { id: 'A1.1', label: 'A1 · البدايات', cefr: 'A1' },
  { id: 'A1.2', label: 'A1 · الأساسيات', cefr: 'A1' },
  { id: 'A2.1', label: 'A2 · التوسّع', cefr: 'A2' },
  { id: 'A2.2', label: 'A2 · الاستقلال', cefr: 'A2' },
];

/**
 * Each unit:
 *  level        → grouping in the path
 *  match        → keywords that bind a deck to this unit (deck title, Arabic)
 *  objective    → what the learner can do after the unit
 *  grammar      → one micro-lesson: title, three short rules, two examples
 */
export const SYLLABUS = [
  {
    id: 'greetings',
    title: 'التحيات والتعريف بالنفس',
    level: 'A1.1',
    emoji: '👋',
    match: ['تحيات', 'تعريف', 'ترحيب', 'saludo', 'greet'],
    objective: 'تُحيّي وتعرّف بنفسك في 30 ثانية.',
    grammar: {
      title: 'فعل ser مع الضمائر',
      rules: ['yo soy = أنا أكون', 'tú eres = أنت تكون', 'él/ella es = هو/هي يكون'],
      examples: [
        { es: 'Yo soy Ahmed.', ar: 'أنا أحمد.' },
        { es: '¿Cómo estás?', ar: 'كيف حالك؟' },
      ],
    },
  },
  {
    id: 'pronouns',
    title: 'الضمائر الشخصية',
    level: 'A1.1',
    emoji: '🙋',
    match: ['ضمائر', 'pronombres'],
    objective: 'تستخدم الضمائر السبعة دون خلط بينها.',
    grammar: {
      title: 'الضمائر السبعة',
      rules: ['yo / tú / él / ella', 'nosotros / vosotros / ellos', 'الفاعل يُحذف غالبًا: hablo = أنا أتحدث'],
      examples: [
        { es: 'Nosotros hablamos español.', ar: 'نحن نتحدث الإسبانية.' },
        { es: 'Ella vive aquí.', ar: 'هي تعيش هنا.' },
      ],
    },
  },
  {
    id: 'family',
    title: 'العائلة',
    level: 'A1.1',
    emoji: '👨‍👩‍👧',
    match: ['عائلة', 'أسرة', 'familia', 'أفراد'],
    objective: 'تصف عائلتك وتقول من معك.',
    grammar: {
      title: 'الملكية: mi / mis',
      rules: ['mi padre = أبي', 'mis padres = والداي', 'تُطابق الجمع فقط'],
      examples: [
        { es: 'Mi madre es profesora.', ar: 'أمي معلمة.' },
        { es: 'Mis hermanos son pequeños.', ar: 'إخوتي صغار.' },
      ],
    },
  },
  {
    id: 'articles',
    title: 'أدوات التعريف والجنس',
    level: 'A1.1',
    emoji: '📗',
    match: ['أدوات', 'تعريف', 'جنس', 'مفردات'],
    objective: 'تعرف لماذا نقول el libro و la casa.',
    grammar: {
      title: 'el / la / los / las',
      rules: ['المذكر غالبًا ينتهي بـ -o → el', 'المؤنث غالبًا ينتهي بـ -a → la', 'الجمع: los / las'],
      examples: [
        { es: 'el libro / los libros', ar: 'الكتاب / الكتب' },
        { es: 'la casa / las casas', ar: 'البيت / البيوت' },
      ],
    },
  },
  {
    id: 'numbers',
    title: 'الأرقام والأعمار',
    level: 'A1.1',
    emoji: '🔢',
    match: ['أرقام', 'رقم', 'números', 'عدد'],
    objective: 'تعدّ إلى 100 وتسأل عن العمر.',
    grammar: {
      title: 'tener للعمر',
      rules: ['tengo 20 años = عمري 20', '¿Cuántos años tienes?', 'الفعل tener لا يُترجم بـ«أملك» هنا'],
      examples: [
        { es: 'Tengo veinte años.', ar: 'عمري عشرون عامًا.' },
        { es: '¿Cuántos hermanos tienes?', ar: 'كم أخًا لديك؟' },
      ],
    },
  },
  {
    id: 'colors',
    title: 'الألوان والوصف',
    level: 'A1.2',
    emoji: '🎨',
    match: ['ألوان', 'لون', 'colores'],
    objective: 'تصف شيئًا بلونه وصفته.',
    grammar: {
      title: 'مطابقة الصفة',
      rules: ['الصفة تتبع الاسم في الجنس والعدد', 'casa blanca / casas blancas', 'الصفة بعد الاسم عادةً'],
      examples: [
        { es: 'una casa blanca', ar: 'بيت أبيض (مؤنث)' },
        { es: 'un coche rojo', ar: 'سيارة حمراء (مذكر)' },
      ],
    },
  },
  {
    id: 'food',
    title: 'الطعام والمطعم',
    level: 'A1.2',
    emoji: '🍽️',
    match: ['طعام', 'مطعم', 'أكل', 'comida', 'restaurante'],
    objective: 'تطلب طعامًا وتدفع الحساب.',
    grammar: {
      title: 'querer + الاسم',
      rules: ['quiero = أريد', 'quisiera = أرغب (أدب أكثر)', 'la cuenta, por favor = الحساب لو سمحت'],
      examples: [
        { es: 'Quiero un café, por favor.', ar: 'أريد قهوة لو سمحت.' },
        { es: 'La cuenta, por favor.', ar: 'الحساب لو سمحت.' },
      ],
    },
  },
  {
    id: 'verbs-ar',
    title: 'أفعال المجموعة -ar',
    level: 'A1.2',
    emoji: '🔧',
    match: ['أفعال', 'تصريف', 'verbos'],
    objective: 'تصرّف فعلًا منتظمًا في المضارع.',
    grammar: {
      title: 'hablar في المضارع',
      rules: ['hablo / hablas / habla', 'hablamos / habláis / hablan', 'الجذر + النهاية'],
      examples: [
        { es: 'Hablo español un poco.', ar: 'أتحدث الإسبانية قليلًا.' },
        { es: '¿Hablas inglés?', ar: 'هل تتحدث الإنجليزية؟' },
      ],
    },
  },
  {
    id: 'time',
    title: 'الوقت والساعة',
    level: 'A1.2',
    emoji: '⏰',
    match: ['وقت', 'ساعة', 'tiempo', 'hora'],
    objective: 'تسأل عن الوقت وتحدد موعدًا.',
    grammar: {
      title: 'الساعة',
      rules: ['¿Qué hora es?', 'es la una / son las dos', 'a las tres = في الثالثة'],
      examples: [
        { es: 'Son las ocho de la mañana.', ar: 'الساعة الثامنة صباحًا.' },
        { es: 'La clase es a las diez.', ar: 'الحصة في العاشرة.' },
      ],
    },
  },
  {
    id: 'places',
    title: 'الأماكن والاتجاهات',
    level: 'A1.2',
    emoji: '🗺️',
    match: ['مكان', 'مدينة', 'اتجاه', 'سفر', 'lugar'],
    objective: 'تسأل عن مكان وتفهم الجواب.',
    grammar: {
      title: 'estar للمكان',
      rules: ['¿Dónde está…?', 'está a la derecha / izquierda', 'en = في، cerca de = قريب من'],
      examples: [
        { es: '¿Dónde está el baño?', ar: 'أين الحمام؟' },
        { es: 'Está cerca de la plaza.', ar: 'إنه قريب من الساحة.' },
      ],
    },
  },
  {
    id: 'questions',
    title: 'السؤال والاستفهام',
    level: 'A2.1',
    emoji: '❓',
    match: ['سؤال', 'استفهام', 'preguntas'],
    objective: 'تكوّن سؤالًا صحيحًا بنفسك.',
    grammar: {
      title: 'أدوات الاستفهام',
      rules: ['qué / cómo / dónde / cuándo / por qué', 'علامة ¿ في البداية', 'الفعل قبل الفاعل غالبًا'],
      examples: [
        { es: '¿Por qué estudias español?', ar: 'لماذا تدرس الإسبانية؟' },
        { es: '¿Cuándo empieza la clase?', ar: 'متى تبدأ الحصة؟' },
      ],
    },
  },
  {
    id: 'reflexive',
    title: 'الروتين اليومي',
    level: 'A2.1',
    emoji: '🌅',
    match: ['روتين', 'يومي', 'انعكاس', 'rutina'],
    objective: 'تحكي يومك من الاستيقاظ إلى النوم.',
    grammar: {
      title: 'الأفعال الانعكاسية',
      rules: ['levantarse = ينهض', 'me levanto / te levantas / se levanta', 'الضمير يسبق الفعل'],
      examples: [
        { es: 'Me levanto a las siete.', ar: 'أستيقظ في السابعة.' },
        { es: 'Se ducha por la mañana.', ar: 'يستحم في الصباح.' },
      ],
    },
  },
  {
    id: 'past',
    title: 'الماضي البسيط',
    level: 'A2.1',
    emoji: '⏪',
    match: ['ماضي', 'pasado', 'pretérito'],
    objective: 'تحكي ما فعلته أمس.',
    grammar: {
      title: 'pretérito -ar',
      rules: ['hablé / hablaste / habló', 'hablamos / hablasteis / hablaron', 'أمس = ayer'],
      examples: [
        { es: 'Ayer trabajé mucho.', ar: 'أمس عملت كثيرًا.' },
        { es: '¿Comiste paella?', ar: 'هل أكلت باييا؟' },
      ],
    },
  },
  {
    id: 'future',
    title: 'المستقبل القريب',
    level: 'A2.1',
    emoji: '⏩',
    match: ['مستقبل', 'futuro', 'خطط'],
    objective: 'تتحدث عن خططك.',
    grammar: {
      title: 'ir a + مصدر',
      rules: ['voy a estudiar = سأدرس', 'vas a + مصدر', 'mañana = غدًا'],
      examples: [
        { es: 'Voy a viajar a España.', ar: 'سأسافر إلى إسبانيا.' },
        { es: '¿Qué vas a hacer mañana?', ar: 'ماذا ستفعل غدًا؟' },
      ],
    },
  },
  {
    id: 'clothes',
    title: 'الملابس والتسوق',
    level: 'A2.1',
    emoji: '👕',
    match: ['ملابس', 'تسوق', 'شراء', 'ropa'],
    objective: 'تشتري وتصف المقاس والسعر.',
    grammar: {
      title: 'السعر والمقاس',
      rules: ['¿Cuánto cuesta?', 'la talla = المقاس', 'me queda bien = يناسبني'],
      examples: [
        { es: '¿Cuánto cuesta esta camisa?', ar: 'كم سعر هذا القميص؟' },
        { es: 'Me queda bien.', ar: 'إنه يناسبني.' },
      ],
    },
  },
  {
    id: 'body',
    title: 'الجسم والصحة',
    level: 'A2.2',
    emoji: '🩺',
    match: ['جسم', 'صحة', 'مرض', 'cuerpo'],
    objective: 'تشرح ما يؤلمك في العيادة.',
    grammar: {
      title: 'doler',
      rules: ['me duele la cabeza = رأسي يؤلمني', 'me duelen los ojos (جمع)', 'tener fiebre = لديه حرارة'],
      examples: [
        { es: 'Me duele la cabeza.', ar: 'رأسي يؤلمني.' },
        { es: 'Tengo fiebre desde ayer.', ar: 'عندي حرارة منذ أمس.' },
      ],
    },
  },
  {
    id: 'stories',
    title: 'القراءة والقصص',
    level: 'A2.2',
    emoji: '📖',
    match: ['قصص', 'قصة', 'قراءة', 'historia'],
    objective: 'تقرأ قصة قصيرة وتفهم الفكرة.',
    grammar: {
      title: 'أدوات الربط',
      rules: ['y = و، pero = لكن', 'porque = لأن', 'después = بعد ذلك'],
      examples: [
        { es: 'Quería salir, pero llovía.', ar: 'أردت الخروج، لكنها كانت تمطر.' },
        { es: 'Llegó tarde porque perdió el tren.', ar: 'وصل متأخرًا لأنه فوّت القطار.' },
      ],
    },
  },
];

/** Deck title → syllabus unit id (first keyword hit wins). */
export function unitIdForDeck(title = '') {
  const t = String(title).toLowerCase();
  if (!t) return null;
  for (const unit of SYLLABUS) {
    if (unit.match.some((k) => t.includes(String(k).toLowerCase()))) return unit.id;
  }
  return null;
}

export const UNIT_BY_ID = SYLLABUS.reduce((acc, u) => {
  acc[u.id] = u;
  return acc;
}, {});

export const LEVEL_ORDER = LEVELS.map((l) => l.id);
