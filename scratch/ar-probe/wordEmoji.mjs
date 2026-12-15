/* =========================================================================
   wordEmoji.js — a visual for a word without any image assets.
   Curated emoji for the course vocabulary, with a category fallback so every
   card gets an illustration. Keys are lowercase Spanish.
   ========================================================================= */

const MAP = {
  /* greetings & politeness */
  hola: '🙋', 'buenos días': '🌅', 'buenas tardes': '🌤️', 'buenas noches': '🌙',
  adiós: '👋', 'hasta luego': '🚶', 'por favor': '🙏', gracias: '🤝',
  'muchas gracias': '🙏', perdón: '🙇', 'lo siento': '😔', 'de nada': '😊',
  'con permiso': '🚪', 'no pasa nada': '🤷', vale: '👌', claro: '💡',
  'me llamo': '🙋', '¿cómo estás?': '❓', bien: '👍', mal: '👎',
  'mucho gusto': '🤝', '¿cómo te llamas?': '❓', sí: '✅', no: '❌',
  'no entiendo': '🤔', '¿puede repetir?': '🔁', 'hablo un poco': '🗣️',
  '¿cuánto cuesta?': '💰', '¿dónde está?': '📍',

  /* family */
  'la familia': '👨‍👩‍👧', 'el padre': '👨', 'la madre': '👩', 'el hijo': '👦',
  'la hija': '👧', 'el hermano': '👦', 'la hermana': '👧', 'el abuelo': '👴',
  'la abuela': '👵', 'el tío': '🧑', 'la tía': '👩', 'el primo': '🧑',
  'la prima': '👩', 'el esposo': '🤵', 'la esposa': '👰', 'los padres': '👫',

  /* numbers */
  uno: '1️⃣', dos: '2️⃣', tres: '3️⃣', cuatro: '4️⃣', cinco: '5️⃣',
  seis: '6️⃣', siete: '7️⃣', ocho: '8️⃣', nueve: '9️⃣', diez: '🔟',
  veinte: '🔢', cincuenta: '🔢', cien: '💯',

  /* food */
  'el agua': '💧', 'el pan': '🍞', 'el café': '☕', 'la leche': '🥛',
  'el té': '🍵', 'el huevo': '🥚', 'el arroz': '🍚', 'el queso': '🧀',
  'el pollo': '🍗', 'el pescado': '🐟', 'la carne': '🥩', 'la ensalada': '🥗',
  'el menú': '📋', 'la cuenta': '🧾', 'la fruta': '🍎', 'el vaso': '🥤',
  'el camarero': '🧑‍🍳', 'la mesa': '🍽️', 'el plato': '🍽️',

  /* colours & adjectives */
  rojo: '🔴', azul: '🔵', verde: '🟢', blanco: '⚪', negro: '⚫',
  amarillo: '🟡', gris: '⚪', marrón: '🟤', grande: '🐘', pequeño: '🐜',
  bueno: '👍', malo: '👎', nuevo: '✨', viejo: '🏚️', feliz: '😄', triste: '😢',

  /* places */
  'la casa': '🏠', 'la calle': '🛣️', 'la ciudad': '🏙️', 'la tienda': '🏪',
  'la escuela': '🏫', 'el hospital': '🏥', 'el banco': '🏦', 'el parque': '🌳',
  'el restaurante': '🍽️', 'el hotel': '🏨', 'el aeropuerto': '✈️',
  'la estación': '🚉', 'la playa': '🏖️', 'el mercado': '🛒',
  'la oficina': '🏢', 'el centro': '🎯',

  /* time & weather */
  'la hora': '🕐', 'el día': '📅', 'la semana': '🗓️', 'el mes': '📆',
  'el año': '📅', hoy: '📅', mañana: '🌅', ayer: '🌙', ahora: '⏰',
  'el sol': '☀️', 'la lluvia': '🌧️', 'el frío': '🥶', 'el calor': '🥵',
  'el verano': '🌞', 'el invierno': '❄️', 'la primavera': '🌸', 'el otoño': '🍂',

  /* home, clothes, body */
  'la cocina': '🍳', 'el baño': '🚿', 'el dormitorio': '🛏️', 'el salón': '🛋️',
  'la cama': '🛏️', 'la silla': '🪑', 'la puerta': '🚪', 'la ventana': '🪟',
  'la camisa': '👔', 'el pantalón': '👖', 'el vestido': '👗', 'los zapatos': '👟',
  'la chaqueta': '🧥', 'el sombrero': '👒',
  'la cabeza': '🧠', 'la mano': '✋', 'el ojo': '👁️', 'el brazo': '💪',
  'la pierna': '🦵', 'el pie': '🦶', 'el corazón': '❤️', 'la espalda': '🔙',
  'me duele': '🤕', 'el médico': '👨‍⚕️', 'la medicina': '💊',

  /* work, travel, animals, hobbies */
  'el trabajo': '💼', 'el dinero': '💵', 'el jefe': '🧑‍💼',
  'el tren': '🚆', 'el autobús': '🚌', 'el coche': '🚗', 'el avión': '✈️',
  'el billete': '🎫', 'la maleta': '🧳',
  'el perro': '🐶', 'el gato': '🐱', 'el pájaro': '🐦', 'el caballo': '🐴',
  'el fútbol': '⚽', 'la música': '🎵', 'bailar': '💃', 'cantar': '🎤',
  'leer': '📖', 'viajar': '🧳', 'cocinar': '🍳', 'correr': '🏃',

  /* directions */
  'a la derecha': '➡️', 'a la izquierda': '⬅️', 'todo recto': '⬆️',
  girar: '↩️', cerca: '📍', lejos: '🛣️', 'el semáforo': '🚦', 'la plaza': '⛲',

  /* verbs */
  ser: '🪪', estar: '📍', tener: '✋', ir: '🚶', querer: '💚',
  hablar: '🗣️', comer: '🍽️', vivir: '🏡', trabajar: '💼', estudiar: '📚',
  poder: '💪', hacer: '🛠️', ver: '👀', decir: '💬',
};

const CATEGORY_FALLBACK = {
  'greetings': '👋', 'politeness': '🙏', 'articles': '📗', 'numbers': '🔢',
  'verbs': '🔧', 'family': '👨‍👩‍👧', 'adjectives': '🎨', 'food': '🍽️',
  'cafe': '☕', 'home': '🏠', 'places': '🏙️', 'prepositions': '🔗',
  'directions': '🧭', 'time': '⏰', 'weather': '🌦️', 'questions': '❓',
  'routine': '🌅', 'past': '⏪', 'plans': '⏩', 'clothes': '👕',
  'health': '🩺', 'animals': '🐾', 'work': '💼', 'travel': '✈️',
  'hobbies': '⚽', 'directions_unit': '🧭',
};

const normalise = (w) => String(w || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** An emoji for the word, or a category emoji, or a neutral card. */
export function emojiFor(word, unitId = '', lessonTitle = '') {
  const key = normalise(word);
  if (MAP[key]) return MAP[key];

  /* try the first significant word of a phrase: «el coche rojo» → el coche */
  const parts = key.split(' ');
  for (let i = 0; i < parts.length; i += 1) {
    const tail = parts.slice(i).join(' ');
    if (MAP[tail]) return MAP[tail];
  }

  const category = String(lessonTitle || '').toLowerCase();
  if (/لون|صفة/.test(category)) return '🎨';
  if (/رقم|أرقام/.test(category)) return '🔢';
  if (/طعام|مطعم|مطبخ/.test(category)) return '🍽️';
  if (/عائلة|أقارب/.test(category)) return '👨‍👩‍👧';
  if (/تحية|تعريف/.test(category)) return '👋';
  if (/أدب|تعامل/.test(category)) return '🙏';
  if (/وقت|زمن/.test(category)) return '⏰';
  if (/منزل|غرف|أثاث/.test(category)) return '🏠';
  if (/ملابس|متجر/.test(category)) return '👕';
  if (/جسم|عيادة|صحة/.test(category)) return '🩺';
  if (/حيوان/.test(category)) return '🐾';
  if (/رياضة|هوايات/.test(category)) return '⚽';
  if (/سفر|نقل|محطة/.test(category)) return '✈️';
  if (/اتجاه|طريق/.test(category)) return '🧭';
  if (/عمل|مهنة/.test(category)) return '💼';
  if (/طقس|فصول/.test(category)) return '🌦️';
  if (/أفعال|ماض|مستقبل|روتين/.test(category)) return '🔧';

  /* path.js passes plan_<id>; the fallback table is keyed by the bare id */
  const bare = String(unitId || '').replace(/^plan_/, '');
  return CATEGORY_FALLBACK[bare] || CATEGORY_FALLBACK[unitId] || '📘';
}


