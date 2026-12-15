/* =========================================================================
   curriculum.js — the actual A1 course.
   Units 1–8 are authored here; units 9–16 live in curriculum-extra.js.
   ========================================================================= */

import { EXTRA_UNITS } from './curriculum-extra';
import { VIDEO_LESSONS } from './videoLessons';
import { EXTRA_UNITS_2 } from './curriculum-extra2';

const I = (es, ar) => ({ es, ar });

const BASE_UNITS = [
  {
    id: 'greetings',
    title: 'التحيات والتعريف',
    level: 'A1.1',
    emoji: '👋',
    objective: 'تُحيّي وتعرّف بنفسك وتشكر بأدب.',
    grammar: {
      title: 'فعل ser + الضمائر',
      rules: ['yo soy = أنا أكون', 'tú eres = أنت تكون', 'él/ella es = هو / هي يكون'],
      examples: [
        { es: 'Yo soy Ahmed.', ar: 'أنا أحمد.' },
        { es: 'Eres muy amable.', ar: 'أنت لطيف جدًا.' },
        { es: '¿Cómo estás? — su verbo es estar, no ser', ar: '«كيف حالك؟» فعلها estar لا ser' },
      ],
    },
    lessons: [
      {
        title: 'التحيات الأساسية',
        items: [
          I('hola', 'مرحبًا'),
          I('buenos días', 'صباح الخير'),
          I('buenas tardes', 'مساء الخير (بعد الظهر)'),
          I('buenas noches', 'مساء الخير / ليلة سعيدة'),
          I('adiós', 'وداعًا'),
          I('hasta luego', 'إلى اللقاء'),
          I('por favor', 'من فضلك'),
          I('gracias', 'شكرًا'),
        ],
      },
      {
        title: 'التعريف بالنفس',
        items: [
          I('me llamo', 'اسمي'),
          I('¿cómo estás?', 'كيف حالك؟'),
          I('bien', 'بخير'),
          I('mal', 'سيئ'),
          I('sí', 'نعم'),
          I('no', 'لا'),
          I('perdón', 'عفوًا / آسف'),
          I('mucho gusto', 'تشرفنا'),
        ],
      },
    ],
    dialogue: {
      context: 'التعريف بالنفس',
      turns: [
        { speaker: 'A', es: '¡Hola! ¿Cómo te llamas?', ar: 'مرحبًا! ما اسمك؟' },
        { speaker: 'B', es: 'Me llamo Ahmed. ¿Y tú?', ar: 'اسمي أحمد. وأنت؟' },
        { speaker: 'A', es: 'Me llamo Sara. Mucho gusto.', ar: 'اسمي سارة. تشرفنا.' },
        { speaker: 'B', es: 'Mucho gusto. ¿Cómo estás?', ar: 'تشرفنا. كيف حالك؟' },
        { speaker: 'A', es: 'Bien, gracias. ¿Y tú?', ar: 'بخير، شكرًا. وأنت؟' },
        { speaker: 'B', es: 'Muy bien, hasta luego.', ar: 'بخير جدًا، إلى اللقاء.' },
      ],
    },
  },
  {
    id: 'family',
    title: 'العائلة',
    level: 'A1.1',
    emoji: '👨‍👩‍👧',
    objective: 'تسمّي أفراد عائلتك وتتحدث عنهم.',
    grammar: {
      title: 'الملكية: mi / mis',
      rules: ['mi padre = أبي', 'mis padres = والداي', 'mi + مفرد، mis + جمع — لا تتغير مع جنس الاسم'],
      examples: [
        { es: 'Mi madre es profesora.', ar: 'أمي معلمة.' },
        { es: 'Mis hermanos son pequeños.', ar: 'إخوتي صغار.' },
      ],
    },
    lessons: [
      {
        title: 'الأسرة المباشرة',
        items: [
          I('la madre', 'الأم'),
          I('el padre', 'الأب'),
          I('el hijo', 'الابن'),
          I('la hija', 'الابنة'),
          I('el hermano', 'الأخ'),
          I('la hermana', 'الأخت'),
          I('la familia', 'العائلة'),
          I('los padres', 'الوالدان'),
        ],
      },
      {
        title: 'الأقارب والعلاقات',
        items: [
          I('el abuelo', 'الجد'),
          I('la abuela', 'الجدة'),
          I('el tío', 'العم / الخال'),
          I('la tía', 'العمة / الخالة'),
          I('el primo', 'ابن العم'),
          I('la prima', 'ابنة العم'),
          I('el esposo', 'الزوج'),
          I('la esposa', 'الزوجة'),
        ],
      },
    ],
  },
  {
    id: 'numbers',
    title: 'الأرقام',
    level: 'A1.1',
    emoji: '🔢',
    objective: 'تعدّ إلى 100 وتسأل عن العمر والسعر.',
    grammar: {
      title: 'tener للعمر',
      rules: ['tengo 20 años = عمري 20', '¿Cuántos años tienes?', 'tener تُستخدم أيضًا للملكية'],
      examples: [
        { es: 'Tengo veinte años.', ar: 'عمري عشرون عامًا.' },
        { es: '¿Cuánto cuesta?', ar: 'كم السعر؟' },
      ],
    },
    lessons: [
      {
        title: 'من 1 إلى 10',
        items: [
          I('uno', 'واحد'),
          I('dos', 'اثنان'),
          I('tres', 'ثلاثة'),
          I('cuatro', 'أربعة'),
          I('cinco', 'خمسة'),
          I('seis', 'ستة'),
          I('siete', 'سبعة'),
          I('ocho', 'ثمانية'),
        ],
      },
      {
        title: 'من 9 إلى 100',
        items: [
          I('nueve', 'تسعة'),
          I('diez', 'عشرة'),
          I('once', 'أحد عشر'),
          I('doce', 'اثنا عشر'),
          I('veinte', 'عشرون'),
          I('treinta', 'ثلاثون'),
          I('cincuenta', 'خمسون'),
          I('cien', 'مئة'),
        ],
      },
    ],
  },
  {
    id: 'food',
    title: 'الطعام والشراب',
    level: 'A1.2',
    emoji: '🍽️',
    objective: 'تطلب طعامًا وشرابًا وتفهم قائمة بسيطة.',
    grammar: {
      title: 'querer + الاسم',
      rules: ['quiero = أريد', 'quisiera = أرغب (أكثر أدبًا)', 'un / una قبل الاسم'],
      examples: [
        { es: 'Quiero un café, por favor.', ar: 'أريد قهوة لو سمحت.' },
        { es: 'La cuenta, por favor.', ar: 'الحساب لو سمحت.' },
      ],
    },
    lessons: [
      {
        title: 'أساسيات المطبخ',
        items: [
          I('el agua', 'الماء'),
          I('el pan', 'الخبز'),
          I('la leche', 'الحليب'),
          I('el café', 'القهوة'),
          I('el té', 'الشاي'),
          I('el arroz', 'الأرز'),
          I('el huevo', 'البيضة'),
          I('el queso', 'الجبن'),
        ],
      },
      {
        title: 'في المطعم',
        items: [
          I('el pollo', 'الدجاج'),
          I('el pescado', 'السمك'),
          I('la carne', 'اللحم'),
          I('la fruta', 'الفاكهة'),
          I('la ensalada', 'السلطة'),
          I('el menú', 'قائمة الطعام'),
          I('la cuenta', 'الحساب'),
          I('el vaso', 'الكوب'),
        ],
      },
    ],
  },
  {
    id: 'adjectives',
    title: 'الصفات والألوان',
    level: 'A1.2',
    emoji: '🎨',
    objective: 'تصف شيئًا بلونه وحالته.',
    grammar: {
      title: 'مطابقة الصفة',
      rules: ['الصفة تتبع الاسم في الجنس والعدد', 'casa blanca / casas blancas', 'الصفة بعد الاسم عادة'],
      examples: [
        { es: 'una casa blanca', ar: 'بيت أبيض' },
        { es: 'un coche rojo', ar: 'سيارة حمراء' },
      ],
    },
    lessons: [
      {
        title: 'الألوان',
        items: [
          I('rojo', 'أحمر'),
          I('azul', 'أزرق'),
          I('verde', 'أخضر'),
          I('amarillo', 'أصفر'),
          I('negro', 'أسود'),
          I('blanco', 'أبيض'),
          I('gris', 'رمادي'),
          I('marrón', 'بني'),
        ],
      },
      {
        title: 'صفات شائعة',
        items: [
          I('grande', 'كبير'),
          I('pequeño', 'صغير'),
          I('bueno', 'جيد'),
          I('malo', 'سيئ'),
          I('nuevo', 'جديد'),
          I('viejo', 'قديم'),
          I('feliz', 'سعيد'),
          I('triste', 'حزين'),
        ],
      },
    ],
  },
  {
    id: 'places',
    title: 'الأماكن والمدينة',
    level: 'A1.2',
    emoji: '🏙️',
    objective: 'تسأل عن مكان وتفهم الاتجاهات.',
    grammar: {
      title: 'estar للمكان',
      rules: ['¿Dónde está…? = أين يوجد…؟', 'en = في', 'a la derecha / izquierda = يمين / يسار'],
      examples: [
        { es: '¿Dónde está el baño?', ar: 'أين الحمام؟' },
        { es: 'Está cerca de la plaza.', ar: 'إنه قريب من الساحة.' },
      ],
    },
    lessons: [
      {
        title: 'أماكن يومية',
        items: [
          I('la casa', 'البيت'),
          I('la calle', 'الشارع'),
          I('la ciudad', 'المدينة'),
          I('la tienda', 'المتجر'),
          I('la escuela', 'المدرسة'),
          I('el hospital', 'المستشفى'),
          I('el banco', 'البنك'),
          I('el parque', 'الحديقة'),
        ],
      },
      {
        title: 'السفر والتنقل',
        items: [
          I('el restaurante', 'المطعم'),
          I('el hotel', 'الفندق'),
          I('el aeropuerto', 'المطار'),
          I('la estación', 'المحطة'),
          I('la playa', 'الشاطئ'),
          I('el mercado', 'السوق'),
          I('la oficina', 'المكتب'),
          I('el centro', 'المركز / الوسط'),
        ],
      },
    ],
  },
  {
    id: 'time',
    title: 'الوقت والزمن',
    level: 'A2.1',
    emoji: '⏰',
    objective: 'تحدد موعدًا وتتحدث عن يومك.',
    grammar: {
      title: 'الساعة والزمن',
      rules: ['¿Qué hora es? = كم الساعة؟', 'es la una / son las dos', 'a las tres = في الثالثة'],
      examples: [
        { es: 'Son las ocho de la mañana.', ar: 'الساعة الثامنة صباحًا.' },
        { es: 'La clase es a las diez.', ar: 'الحصة في العاشرة.' },
      ],
    },
    lessons: [
      {
        title: 'وحدات الزمن',
        items: [
          I('la hora', 'الساعة'),
          I('el minuto', 'الدقيقة'),
          I('el día', 'اليوم'),
          I('la semana', 'الأسبوع'),
          I('el mes', 'الشهر'),
          I('el año', 'السنة'),
          I('el lunes', 'الاثنين'),
          I('el viernes', 'الجمعة'),
        ],
      },
      {
        title: 'ظروف الزمن',
        items: [
          I('hoy', 'اليوم'),
          I('ayer', 'أمس'),
          I('mañana', 'غدًا'),
          I('ahora', 'الآن'),
          I('luego', 'بعد ذلك'),
          I('siempre', 'دائمًا'),
          I('nunca', 'أبدًا'),
          I('temprano', 'مبكرًا'),
        ],
      },
    ],
  },
  {
    id: 'verbs',
    title: 'أفعال أساسية',
    level: 'A2.1',
    emoji: '🔧',
    objective: 'تصرّف أهم عشرة أفعال وتكوّن جملة بسيطة.',
    grammar: {
      title: 'المضارع المنتظم',
      rules: ['hablo / hablas / habla', 'como / comes / come', 'الفاعل يُحذف غالبًا'],
      examples: [
        { es: 'Hablo español un poco.', ar: 'أتحدث الإسبانية قليلًا.' },
        { es: '¿Comes carne?', ar: 'هل تأكل اللحم؟' },
      ],
    },
    lessons: [
      {
        title: 'أفعال أساسية 1',
        items: [
          I('ser', 'يكون (صفة دائمة)'),
          I('estar', 'يكون (حالة/مكان)'),
          I('tener', 'يملك / لديه'),
          I('hacer', 'يفعل / يصنع'),
          I('ir', 'يذهب'),
          I('comer', 'يأكل'),
          I('beber', 'يشرب'),
          I('hablar', 'يتحدث'),
        ],
      },
      {
        title: 'أفعال أساسية 2',
        items: [
          I('vivir', 'يعيش'),
          I('trabajar', 'يعمل'),
          I('estudiar', 'يدرس'),
          I('querer', 'يريد'),
          I('poder', 'يستطيع'),
          I('ver', 'يرى'),
          I('decir', 'يقول'),
          I('venir', 'يأتي'),
        ],
      },
    ],
  },
];

export const CURRICULUM = [...BASE_UNITS, ...EXTRA_UNITS, ...EXTRA_UNITS_2].map((u) => ({
  ...u,
  /* one auto-generated video lesson per downloaded clip in this unit */
  lessons: [...u.lessons, ...(VIDEO_LESSONS[u.id] || [])],
}));

export const CURRICULUM_ITEMS = CURRICULUM.reduce(
  (n, u) => n + u.lessons.reduce((m, l) => m + l.items.length, 0),
  0
);

export const unitById = (id) => CURRICULUM.find((u) => u.id === id) || null;


