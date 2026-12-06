/* =========================================================================
   curriculum-extra2.js — units 17–24 + dialogues.
   Topics that were missing: health, clothes, weather, home, work, travel,
   animals, hobbies. Units 18/19/21/22 also carry a short dialogue.
   ========================================================================= */

const I = (es, ar) => ({ es, ar });

export const EXTRA_UNITS_2 = [
  {
    id: 'health',
    title: 'الصحة والجسم',
    level: 'A2.1',
    emoji: '🩺',
    objective: 'تشرح ما يؤلمك وتتصرف في العيادة.',
    grammar: {
      title: 'doler — يؤلم',
      rules: ['me duele la cabeza = رأسي يؤلمني', 'me duelen los ojos (جمع)', 'tener fiebre = عندي حرارة'],
      examples: [
        { es: 'Me duele la cabeza.', ar: 'رأسي يؤلمني.' },
        { es: 'Tengo fiebre desde ayer.', ar: 'عندي حرارة منذ أمس.' },
      ],
    },
    lessons: [
      {
        title: 'أعضاء الجسم',
        items: [
          I('la cabeza', 'الرأس'),
          I('el ojo', 'العين'),
          I('la mano', 'اليد'),
          I('el pie', 'القدم'),
          I('el estómago', 'المعدة'),
          I('la espalda', 'الظهر'),
          I('el diente', 'السن'),
          I('el brazo', 'الذراع'),
        ],
      },
      {
        title: 'في العيادة',
        items: [
          I('me duele', 'يؤلمني'),
          I('tengo fiebre', 'عندي حرارة'),
          I('estoy enfermo', 'أنا مريض'),
          I('el médico', 'الطبيب'),
          I('la farmacia', 'الصيدلية'),
          I('la pastilla', 'الحبة / الدواء'),
          I('mejor', 'أفضل'),
          I('peor', 'أسوأ'),
        ],
      },
    ],
    dialogue: {
      context: 'في العيادة',
      turns: [
        { speaker: 'A', es: 'Buenos días, ¿qué le pasa?', ar: 'صباح الخير، ما بك؟' },
        { speaker: 'B', es: 'Me duele la cabeza y tengo fiebre.', ar: 'رأسي يؤلمني وعندي حرارة.' },
        { speaker: 'A', es: '¿Desde cuándo?', ar: 'منذ متى؟' },
        { speaker: 'B', es: 'Desde ayer por la noche.', ar: 'منذ أمس ليلًا.' },
        { speaker: 'A', es: 'Tome esta pastilla dos veces al día.', ar: 'خذ هذه الحبة مرتين يوميًا.' },
        { speaker: 'B', es: 'Gracias, doctor.', ar: 'شكرًا يا دكتور.' },
      ],
    },
  },
  {
    id: 'clothes',
    title: 'الملابس والتسوق',
    level: 'A2.1',
    emoji: '👕',
    objective: 'تشتري ملابس وتسأل عن المقاس والسعر.',
    grammar: {
      title: 'السعر والمقاس',
      rules: ['¿Cuánto cuesta? = كم السعر؟', 'la talla = المقاس', 'me queda bien = يناسبني'],
      examples: [
        { es: '¿Cuánto cuesta esta camisa?', ar: 'كم سعر هذا القميص؟' },
        { es: 'Me queda bien.', ar: 'إنه يناسبني.' },
      ],
    },
    lessons: [
      {
        title: 'الملابس',
        items: [
          I('la camisa', 'القميص'),
          I('el pantalón', 'البنطال'),
          I('el vestido', 'الفستان'),
          I('los zapatos', 'الحذاء'),
          I('el abrigo', 'المعطف'),
          I('la falda', 'التنورة'),
          I('los calcetines', 'الجوارب'),
          I('el sombrero', 'القبعة'),
        ],
      },
      {
        title: 'في المتجر',
        items: [
          I('la talla', 'المقاس'),
          I('el probador', 'غرفة القياس'),
          I('el precio', 'السعر'),
          I('caro', 'غالٍ'),
          I('barato', 'رخيص'),
          I('el descuento', 'الخصم'),
          I('pago con tarjeta', 'أدفع بالبطاقة'),
          I('me lo llevo', 'سآخذه'),
        ],
      },
    ],
    dialogue: {
      context: 'في متجر الملابس',
      turns: [
        { speaker: 'A', es: 'Buenas tardes, ¿le ayudo?', ar: 'مساء الخير، هل أساعدك؟' },
        { speaker: 'B', es: 'Sí, busco una camisa azul.', ar: 'نعم، أبحث عن قميص أزرق.' },
        { speaker: 'A', es: '¿Qué talla usa?', ar: 'ما مقاسك؟' },
        { speaker: 'B', es: 'La talla mediana, por favor.', ar: 'المقاس المتوسط لو سمحت.' },
        { speaker: 'A', es: '¿Le gusta esta?', ar: 'هل تعجبك هذه؟' },
        { speaker: 'B', es: 'Sí, ¿cuánto cuesta?', ar: 'نعم، كم سعرها؟' },
        { speaker: 'A', es: 'Veinte euros.', ar: 'عشرون يورو.' },
        { speaker: 'B', es: 'Me la llevo. ¿Puedo pagar con tarjeta?', ar: 'سآخذها. هل أدفع بالبطاقة؟' },
      ],
    },
  },
  {
    id: 'weather',
    title: 'الطقس والفصول',
    level: 'A2.1',
    emoji: '🌦️',
    objective: 'تتحدث عن الطقس والفصول.',
    grammar: {
      title: 'hace + الطقس',
      rules: ['hace calor / hace frío', 'llueve = تمطر، nieva = تثلج', '¿Qué tiempo hace? = كيف الطقس؟'],
      examples: [
        { es: 'Hoy hace mucho calor.', ar: 'اليوم الجو حار جدًا.' },
        { es: 'En invierno nieva.', ar: 'في الشتاء تثلج.' },
      ],
    },
    lessons: [
      {
        title: 'الطقس',
        items: [
          I('el sol', 'الشمس'),
          I('la lluvia', 'المطر'),
          I('la nieve', 'الثلج'),
          I('el viento', 'الريح'),
          I('el calor', 'الحرارة'),
          I('el frío', 'البرد'),
          I('nublado', 'غائم'),
          I('la temperatura', 'درجة الحرارة'),
        ],
      },
      {
        title: 'الفصول',
        items: [
          I('la primavera', 'الربيع'),
          I('el verano', 'الصيف'),
          I('el otoño', 'الخريف'),
          I('el invierno', 'الشتاء'),
          I('hace calor', 'الجو حار'),
          I('hace frío', 'الجو بارد'),
          I('llueve', 'تمطر'),
          I('nieva', 'تثلج'),
        ],
      },
    ],
  },
  {
    id: 'home',
    title: 'المنزل والغرف',
    level: 'A2.1',
    emoji: '🏠',
    objective: 'تصف منزلك وأثاثه.',
    grammar: {
      title: 'hay / está',
      rules: ['hay = يوجد (غير محدد)', 'está = موجود (محدد)', 'en la cocina = في المطبخ'],
      examples: [
        { es: 'Hay una mesa en la cocina.', ar: 'توجد طاولة في المطبخ.' },
        { es: 'El baño está a la derecha.', ar: 'الحمام على اليمين.' },
      ],
    },
    lessons: [
      {
        title: 'غرف المنزل',
        items: [
          I('la sala', 'غرفة الجلوس'),
          I('la cocina', 'المطبخ'),
          I('el baño', 'الحمام'),
          I('el dormitorio', 'غرفة النوم'),
          I('el balcón', 'الشرفة'),
          I('el jardín', 'الحديقة'),
          I('la puerta', 'الباب'),
          I('la ventana', 'النافذة'),
        ],
      },
      {
        title: 'الأثاث',
        items: [
          I('la cama', 'السرير'),
          I('la silla', 'الكرسي'),
          I('la mesa', 'الطاولة'),
          I('el sofá', 'الأريكة'),
          I('la lámpara', 'المصباح'),
          I('el espejo', 'المرآة'),
          I('la nevera', 'الثلاجة'),
          I('el armario', 'الخزانة'),
        ],
      },
    ],
  },
  {
    id: 'work',
    title: 'العمل والمهن',
    level: 'A2.2',
    emoji: '💼',
    objective: 'تتحدث عن عملك ومهنك.',
    grammar: {
      title: '¿En qué trabajas?',
      rules: ['soy + مهنة (بدون أداة)', 'trabajo en + مكان', 'trabajo como + مهنة'],
      examples: [
        { es: 'Soy estudiante.', ar: 'أنا طالب.' },
        { es: 'Trabajo en una oficina.', ar: 'أعمل في مكتب.' },
      ],
    },
    lessons: [
      {
        title: 'المهن',
        items: [
          I('el médico', 'الطبيب'),
          I('el profesor', 'المعلم'),
          I('el ingeniero', 'المهندس'),
          I('el estudiante', 'الطالب'),
          I('el camarero', 'النادل'),
          I('el conductor', 'السائق'),
          I('el comerciante', 'التاجر'),
          I('el programador', 'المبرمج'),
        ],
      },
      {
        title: 'في العمل',
        items: [
          I('el trabajo', 'العمل'),
          I('la oficina', 'المكتب'),
          I('el jefe', 'المدير'),
          I('el compañero', 'الزميل'),
          I('la reunión', 'الاجتماع'),
          I('el sueldo', 'الراتب'),
          I('empiezo a las ocho', 'أبدأ في الثامنة'),
          I('¿en qué trabajas?', 'في أي مجال تعمل؟'),
        ],
      },
    ],
    dialogue: {
      context: 'تعريف بالعمل',
      turns: [
        { speaker: 'A', es: '¿En qué trabajas?', ar: 'في أي مجال تعمل؟' },
        { speaker: 'B', es: 'Trabajo en una oficina.', ar: 'أعمل في مكتب.' },
        { speaker: 'A', es: '¿Y qué haces exactamente?', ar: 'وماذا تفعل بالتحديد؟' },
        { speaker: 'B', es: 'Soy programador.', ar: 'أنا مبرمج.' },
        { speaker: 'A', es: '¿Te gusta tu trabajo?', ar: 'هل تحب عملك؟' },
        { speaker: 'B', es: 'Sí, mucho.', ar: 'نعم، كثيرًا.' },
      ],
    },
  },
  {
    id: 'travel',
    title: 'السفر والمواصلات',
    level: 'A2.2',
    emoji: '✈️',
    objective: 'تحجز تذكرة وتسأل عن الرحلات.',
    grammar: {
      title: 'salir / llegar',
      rules: ['¿A qué hora sale el tren?', 'el avión llega a las dos', 'un billete a Madrid'],
      examples: [
        { es: '¿A qué hora sale el tren?', ar: 'متى يقلع القطار؟' },
        { es: 'Quiero un billete a Madrid.', ar: 'أريد تذكرة إلى مدريد.' },
      ],
    },
    lessons: [
      {
        title: 'وسائل النقل',
        items: [
          I('el tren', 'القطار'),
          I('el autobús', 'الباص'),
          I('el avión', 'الطائرة'),
          I('el coche', 'السيارة'),
          I('el taxi', 'التاكسي'),
          I('el metro', 'المترو'),
          I('la bicicleta', 'الدراجة'),
          I('el barco', 'السفينة'),
        ],
      },
      {
        title: 'في المحطة',
        items: [
          I('el billete', 'التذكرة'),
          I('la estación', 'المحطة'),
          I('el aeropuerto', 'المطار'),
          I('la maleta', 'الحقيبة'),
          I('el pasaporte', 'جواز السفر'),
          I('la salida', 'المغادرة'),
          I('la llegada', 'الوصول'),
          I('el retraso', 'التأخير'),
        ],
      },
    ],
    dialogue: {
      context: 'في محطة القطار',
      turns: [
        { speaker: 'A', es: 'Buenos días, ¿a qué hora sale el tren a Madrid?', ar: 'صباح الخير، متى يقلع قطار مدريد؟' },
        { speaker: 'B', es: 'Sale a las nueve y media.', ar: 'يقلع في التاسعة والنصف.' },
        { speaker: 'A', es: '¿Cuánto cuesta el billete?', ar: 'كم سعر التذكرة؟' },
        { speaker: 'B', es: 'Treinta euros.', ar: 'ثلاثون يورو.' },
        { speaker: 'A', es: 'Quiero dos billetes, por favor.', ar: 'أريد تذكرتين لو سمحت.' },
        { speaker: 'B', es: 'Son sesenta euros. Buen viaje.', ar: 'ستون يورو. رحلة سعيدة.' },
      ],
    },
  },
  {
    id: 'animals',
    title: 'الحيوانات',
    level: 'A2.2',
    emoji: '🐾',
    objective: 'تسمّي الحيوانات وتصف حيوانك.',
    grammar: {
      title: 'me gustan',
      rules: ['me gusta el perro (مفرد)', 'me gustan los perros (جمع)', 'tengo un gato = عندي قط'],
      examples: [
        { es: 'Me gustan los animales.', ar: 'أحب الحيوانات.' },
        { es: 'Tengo un gato en casa.', ar: 'عندي قط في البيت.' },
      ],
    },
    lessons: [
      {
        title: 'حيوانات شائعة',
        items: [
          I('el perro', 'الكلب'),
          I('el gato', 'القط'),
          I('el pájaro', 'العصفور'),
          I('el caballo', 'الحصان'),
          I('el pez', 'السمكة'),
          I('la vaca', 'البقرة'),
          I('el ratón', 'الفأر'),
          I('el león', 'الأسد'),
        ],
      },
      {
        title: 'عبارات عن الحيوانات',
        items: [
          I('tengo un gato', 'عندي قط'),
          I('el perro come', 'الكلب يأكل'),
          I('los pájaros cantan', 'العصافير تغني'),
          I('me gustan los animales', 'أحب الحيوانات'),
          I('es muy grande', 'إنه كبير جدًا'),
          I('es pequeño', 'إنه صغير'),
          I('en el campo', 'في الريف'),
          I('en la ciudad', 'في المدينة'),
        ],
      },
    ],
  },
  {
    id: 'hobbies',
    title: 'الهوايات والرياضة',
    level: 'A2.2',
    emoji: '⚽',
    objective: 'تتحدث عن هواياتك وما تحب فعله.',
    grammar: {
      title: 'me gusta + مصدر',
      rules: ['me gusta leer = أحب القراءة', 'juego al fútbol', 'voy al cine'],
      examples: [
        { es: 'Me gusta leer por la noche.', ar: 'أحب القراءة في الليل.' },
        { es: 'Juego al fútbol los sábados.', ar: 'ألعب كرة القدم أيام السبت.' },
      ],
    },
    lessons: [
      {
        title: 'الرياضة',
        items: [
          I('el fútbol', 'كرة القدم'),
          I('el baloncesto', 'كرة السلة'),
          I('nadar', 'يسبح'),
          I('correr', 'يجري'),
          I('jugar', 'يلعب'),
          I('el gimnasio', 'النادي الرياضي'),
          I('el equipo', 'الفريق'),
          I('ganar', 'يفوز'),
        ],
      },
      {
        title: 'هوايات',
        items: [
          I('la música', 'الموسيقى'),
          I('leer', 'يقرأ'),
          I('el cine', 'السينما'),
          I('viajar', 'يسافر'),
          I('bailar', 'يرقص'),
          I('cocinar', 'يطبخ'),
          I('me gusta leer', 'أحب القراءة'),
          I('escucho música', 'أستمع إلى الموسيقى'),
        ],
      },
    ],
  },

  {
    id: 'directions',
    title: 'الاتجاهات والطريق',
    level: 'A2.2',
    emoji: '🧭',
    objective: 'تسأل عن الطريق وتفهم الاتجاهات وتعطيها.',
    grammar: {
      title: 'إعطاء الاتجاهات',
      rules: ['sigue todo recto = تابع مستقيمًا', 'gira a la derecha / izquierda = انعطف يمينًا / يسارًا', 'está cerca de aquí = قريب من هنا'],
      examples: [
        { es: 'Sigue todo recto y gira a la izquierda.', ar: 'تابع مستقيمًا ثم انعطف يسارًا.' },
        { es: 'La estación está cerca de aquí.', ar: 'المحطة قريبة من هنا.' },
      ],
    },
    lessons: [
      {
        title: 'الاتجاهات الأساسية',
        items: [
          I('a la derecha', 'على اليمين'),
          I('a la izquierda', 'على اليسار'),
          I('todo recto', 'على طول / مستقيمًا'),
          I('girar', 'يلتف / ينعطف'),
          I('cerca', 'قريب'),
          I('lejos', 'بعيد'),
          I('delante de', 'أمام'),
          I('detrás de', 'خلف'),
        ],
      },
      {
        title: 'السؤال عن الطريق',
        items: [
          I('¿dónde está…?', 'أين يوجد…؟'),
          I('¿cómo llego a…?', 'كيف أصل إلى…؟'),
          I('sigue recto', 'تابع مستقيمًا'),
          I('la primera calle', 'أول شارع'),
          I('el semáforo', 'إشارة المرور'),
          I('la plaza', 'الساحة'),
          I('está cerca de aquí', 'قريب من هنا'),
          I('estoy perdido', 'أنا تائه'),
        ],
      },
    ],
    dialogue: {
      context: 'السؤال عن الطريق',
      turns: [
        { speaker: 'A', es: 'Perdone, ¿dónde está la estación?', ar: 'عفوًا، أين المحطة؟' },
        { speaker: 'B', es: 'Sigue todo recto y gira a la derecha.', ar: 'تابع مستقيمًا ثم انعطف يمينًا.' },
        { speaker: 'A', es: '¿Está lejos?', ar: 'هل هي بعيدة؟' },
        { speaker: 'B', es: 'No, está cerca. Cinco minutos.', ar: 'لا، إنها قريبة. خمس دقائق.' },
        { speaker: 'A', es: 'Muchas gracias.', ar: 'شكرًا جزيلًا.' },
        { speaker: 'B', es: 'De nada, buen viaje.', ar: 'لا شكر على واجب، رحلة سعيدة.' },
      ],
    },
  },
];

