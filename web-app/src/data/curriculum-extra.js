/* =========================================================================
   curriculum-extra.js — units 9–16 of the A1 course.
   Adds articles, prepositions, politeness, routine, past, plans, questions
   and two situational dialogue units (café / hotel).
   ========================================================================= */

const I = (es, ar) => ({ es, ar });

export const EXTRA_UNITS = [
  {
    id: 'articles',
    title: 'أدوات التعريف والجنس',
    level: 'A1.2',
    emoji: '📗',
    objective: 'تعرف لماذا نقول el libro و la casa، وتستخدم un/una.',
    grammar: {
      title: 'el / la / los / las',
      rules: ['المذكر غالبًا -o → el', 'المؤنث غالبًا -a → la', 'الجمع: los / las'],
      examples: [
        { es: 'el libro / los libros', ar: 'الكتاب / الكتب' },
        { es: 'la casa / las casas', ar: 'البيت / البيوت' },
      ],
    },
    lessons: [
      {
        title: 'أدوات التعريف',
        items: [
          I('el', 'الـ (مذكر)'),
          I('la', 'الـ (مؤنث)'),
          I('los', 'الـ (جمع مذكر)'),
          I('las', 'الـ (جمع مؤنث)'),
          I('el libro', 'الكتاب'),
          I('la mesa', 'الطاولة'),
          I('los amigos', 'الأصدقاء'),
          I('las casas', 'البيوت'),
        ],
      },
      {
        title: 'أدوات النكرة',
        items: [
          I('un', 'أحد / واحد (مذكر)'),
          I('una', 'إحدى / واحدة (مؤنث)'),
          I('unos', 'بعض (مذكر)'),
          I('unas', 'بعض (مؤنث)'),
          I('un café', 'قهوة (واحدة)'),
          I('una mesa', 'طاولة (واحدة)'),
          I('unos libros', 'بعض الكتب'),
          I('unas flores', 'بعض الزهور'),
        ],
      },
    ],
  },
  {
    id: 'prepositions',
    title: 'الضمائر وحروف الجر',
    level: 'A1.2',
    emoji: '🔗',
    objective: 'تربط الكلمات في جملة قصيرة صحيحة.',
    grammar: {
      title: 'de / en / a / con',
      rules: ['de = من / لِـ', 'en = في', 'a = إلى، con = مع'],
      examples: [
        { es: 'Voy a la casa de mi amigo.', ar: 'أذهب إلى بيت صديقي.' },
        { es: 'Estoy en el trabajo con Ana.', ar: 'أنا في العمل مع آنا.' },
      ],
    },
    lessons: [
      {
        title: 'الضمائر',
        items: [
          I('yo', 'أنا'),
          I('tú', 'أنت'),
          I('él', 'هو'),
          I('ella', 'هي'),
          I('nosotros', 'نحن'),
          I('vosotros', 'أنتم'),
          I('ellos', 'هم'),
          I('ustedes', 'أنتم (رسمي)'),
        ],
      },
      {
        title: 'حروف الجر',
        items: [
          I('de', 'من / لِـ'),
          I('en', 'في'),
          I('a', 'إلى'),
          I('con', 'مع'),
          I('sin', 'بدون'),
          I('para', 'من أجل'),
          I('por', 'بسبب / عبر'),
          I('entre', 'بين'),
        ],
      },
    ],
  },
  {
    id: 'politeness',
    title: 'المجاملات والتعامل',
    level: 'A1.2',
    emoji: '🙏',
    objective: 'تتعامل بأدب في المواقف اليومية.',
    grammar: {
      title: 'طلب مهذب',
      rules: ['por favor = من فضلك', 'disculpe = عفوًا (رسمي)', '¿me puede ayudar? = هل يمكنك مساعدتي؟'],
      examples: [
        { es: 'Disculpe, ¿me puede ayudar?', ar: 'عفوًا، هل يمكنك مساعدتي؟' },
        { es: 'De nada, con mucho gusto.', ar: 'لا شكر على واجب، بكل سرور.' },
      ],
    },
    lessons: [
      {
        title: 'كلمات الأدب',
        items: [
          I('de nada', 'لا شكر على واجب'),
          I('disculpe', 'عفوًا (رسمي)'),
          I('con permiso', 'بإذنك'),
          I('claro', 'بالطبع'),
          I('vale', 'حسنًا'),
          I('lo siento', 'أنا آسف'),
          I('muy amable', 'لطيف جدًا'),
          I('no pasa nada', 'لا مشكلة'),
        ],
      },
      {
        title: 'جمل تعامل',
        items: [
          I('¿me puede ayudar?', 'هل يمكنك مساعدتي؟'),
          I('¿dónde está el baño?', 'أين الحمام؟'),
          I('¿cuánto cuesta?', 'كم السعر؟'),
          I('no entiendo', 'لا أفهم'),
          I('¿puede repetir?', 'هل يمكنك الإعادة؟'),
          I('hablo un poco de español', 'أتحدث الإسبانية قليلًا'),
          I('¿habla árabe?', 'هل تتحدث العربية؟'),
          I('muchas gracias', 'شكرًا جزيلًا'),
        ],
      },
    ],
  },
  {
    id: 'routine',
    title: 'الروتين اليومي',
    level: 'A2.1',
    emoji: '🌅',
    objective: 'تحكي يومك من الصباح إلى الليل.',
    grammar: {
      title: 'الأفعال الانعكاسية',
      rules: ['levantarse = ينهض', 'me levanto / te levantas / se levanta', 'الضمير يسبق الفعل'],
      examples: [
        { es: 'Me levanto a las siete.', ar: 'أستيقظ في السابعة.' },
        { es: 'Se ducha por la mañana.', ar: 'يستحم في الصباح.' },
      ],
    },
    lessons: [
      {
        title: 'أفعال الروتين',
        items: [
          I('levantarse', 'ينهض / يستيقظ'),
          I('ducharse', 'يستحم'),
          I('desayunar', 'يتناول الفطور'),
          I('trabajar', 'يعمل'),
          I('almorzar', 'يتناول الغداء'),
          I('volver a casa', 'يعود إلى البيت'),
          I('cenar', 'يتناول العشاء'),
          I('dormirse', 'ينام'),
        ],
      },
      {
        title: 'جمل يومية',
        items: [
          I('me levanto a las siete', 'أستيقظ في السابعة'),
          I('desayuno café y pan', 'أتناول القهوة والخبز في الفطور'),
          I('voy al trabajo en coche', 'أذهب إلى العمل بالسيارة'),
          I('como a las dos', 'أتناول الغداء في الثانية'),
          I('vuelvo a casa a las seis', 'أعود إلى البيت في السادسة'),
          I('ceno con mi familia', 'أتناول العشاء مع عائلتي'),
          I('veo la televisión un rato', 'أشاهد التلفاز قليلًا'),
          I('me duermo a las once', 'أنام في الحادية عشرة'),
        ],
      },
    ],
  },
  {
    id: 'past',
    title: 'الماضي البسيط',
    level: 'A2.1',
    emoji: '⏪',
    objective: 'تحكي ما فعلته أمس.',
    grammar: {
      title: 'الماضي: -ar و -er/-ir',
      rules: ['hablé / hablaste / habló', 'hablamos / hablasteis / hablaron', 'comí / comiste / comió (فعل -er)', 'ayer = أمس'],
      examples: [
        { es: 'Ayer trabajé mucho.', ar: 'أمس عملت كثيرًا.' },
        { es: '¿Comiste paella?', ar: 'هل أكلت باييا؟' },
      ],
    },
    lessons: [
      {
        title: 'أفعال الماضي',
        items: [
          I('fui', 'ذهبت'),
          I('comí', 'أكلت'),
          I('hablé', 'تحدثت'),
          I('trabajé', 'عملت'),
          I('viajé', 'سافرت'),
          I('vi', 'رأيت'),
          I('llegué', 'وصلت'),
          I('compré', 'اشتريت'),
        ],
      },
      {
        title: 'جمل عن أمس',
        items: [
          I('ayer fui al mercado', 'أمس ذهبت إلى السوق'),
          I('comí con mis amigos', 'أكلت مع أصدقائي'),
          I('trabajé hasta las ocho', 'عملت حتى الثامنة'),
          I('vi una película buena', 'شاهدت فيلمًا جيدًا'),
          I('llegué tarde a casa', 'وصلت متأخرًا إلى البيت'),
          I('no dormí bien', 'لم أنم جيدًا'),
          I('fue un día largo', 'كان يومًا طويلًا'),
          I('¿qué hiciste ayer?', 'ماذا فعلت أمس؟'),
        ],
      },
    ],
  },
  {
    id: 'plans',
    title: 'المستقبل والخطط',
    level: 'A2.1',
    emoji: '⏩',
    objective: 'تتحدث عن خططك للأسبوع القادم.',
    grammar: {
      title: 'ir a + مصدر',
      rules: ['voy a estudiar = سأدرس', 'vas a + مصدر', 'mañana = غدًا'],
      examples: [
        { es: 'Voy a viajar a España.', ar: 'سأسافر إلى إسبانيا.' },
        { es: '¿Qué vas a hacer mañana?', ar: 'ماذا ستفعل غدًا؟' },
      ],
    },
    lessons: [
      {
        title: 'التعبير عن الخطط',
        items: [
          I('voy a', 'سوف'),
          I('vas a', 'سوف (أنت)'),
          I('mañana', 'غدًا'),
          I('la semana que viene', 'الأسبوع القادم'),
          I('quiero', 'أريد'),
          I('pienso', 'أفكر / أنوي'),
          I('tal vez', 'ربما'),
          I('espero', 'آمل'),
        ],
      },
      {
        title: 'جمل الخطط',
        items: [
          I('voy a estudiar español', 'سأدرس الإسبانية'),
          I('vamos a viajar en verano', 'سنسافر في الصيف'),
          I('mañana voy a trabajar', 'غدًا سأعمل'),
          I('quiero aprender rápido', 'أريد أن أتعلم بسرعة'),
          I('la semana que viene empiezo el curso', 'الأسبوع القادم أبدأ الدورة'),
          I('¿qué vas a hacer el fin de semana?', 'ماذا ستفعل في نهاية الأسبوع؟'),
          I('tal vez vaya a la playa', 'ربما أذهب إلى الشاطئ'),
          I('espero verte pronto', 'آمل أن أراك قريبًا'),
        ],
      },
    ],
  },
  {
    id: 'questions',
    title: 'السؤال والاستفهام',
    level: 'A2.1',
    emoji: '❓',
    objective: 'تكوّن سؤالًا صحيحًا بنفسك.',
    grammar: {
      title: 'أدوات الاستفهام',
      rules: ['qué / cómo / dónde / cuándo', 'por qué / quién / cuánto', 'علامة ¿ في البداية'],
      examples: [
        { es: '¿Por qué estudias español?', ar: 'لماذا تدرس الإسبانية؟' },
        { es: '¿Cuándo empieza la clase?', ar: 'متى تبدأ الحصة؟' },
      ],
    },
    lessons: [
      {
        title: 'أدوات السؤال',
        items: [
          I('qué', 'ماذا'),
          I('cómo', 'كيف'),
          I('dónde', 'أين'),
          I('cuándo', 'متى'),
          I('por qué', 'لماذا'),
          I('quién', 'من'),
          I('cuánto', 'كم'),
          I('cuál', 'أي'),
        ],
      },
      {
        title: 'أسئلة جاهزة',
        items: [
          I('¿qué es esto?', 'ما هذا؟'),
          I('¿cómo te llamas?', 'ما اسمك؟'),
          I('¿dónde vives?', 'أين تعيش؟'),
          I('¿cuándo llegas?', 'متى تصل؟'),
          I('¿por qué no vienes?', 'لماذا لا تأتي؟'),
          I('¿quién es él?', 'من هو؟'),
          I('¿cuánto cuesta esto?', 'كم سعر هذا؟'),
          I('¿cuál prefieres?', 'أي واحد تفضل؟'),
        ],
      },
    ],
  },
  {
    id: 'cafe',
    title: 'حوار: في المقهى',
    level: 'A2.2',
    emoji: '☕',
    objective: 'تطلب في مقهى وتفهم رد النادل.',
    grammar: {
      title: 'الطلب المهذب',
      rules: ['quisiera = أرغب', 'para mí = بالنسبة لي', '¿algo más? = شيء آخر؟'],
      examples: [
        { es: 'Quisiera un café con leche.', ar: 'أرغب بقهوة بالحليب.' },
        { es: '¿Algo más? No, gracias.', ar: 'شيء آخر؟ لا، شكرًا.' },
      ],
    },
    lessons: [
      {
        title: 'طلب ورد',
        items: [
          I('buenos días, una mesa para dos', 'صباح الخير، طاولة لشخصين'),
          I('quisiera un café con leche', 'أرغب بقهوة بالحليب'),
          I('un té y un agua, por favor', 'شاي وماء لو سمحت'),
          I('¿algo más?', 'شيء آخر؟'),
          I('no, gracias, eso es todo', 'لا شكرًا، هذا كل شيء'),
          I('la cuenta, por favor', 'الحساب لو سمحت'),
          I('¿puedo pagar con tarjeta?', 'هل أستطيع الدفع بالبطاقة؟'),
          I('muchas gracias, muy amable', 'شكرًا جزيلًا، لطيف جدًا'),
        ],
      },
      {
        title: 'مفردات المقهى',
        items: [
          I('el camarero', 'النادل'),
          I('la taza', 'الفنجان'),
          I('el azúcar', 'السكر'),
          I('el vaso de agua', 'كوب الماء'),
          I('la propina', 'البقشيش'),
          I('el desayuno', 'الفطور'),
          I('la terraza', 'التراس'),
          I('la factura', 'الفاتورة'),
        ],
      },
    ],
  },
];

