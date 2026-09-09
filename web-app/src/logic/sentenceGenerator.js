// Dynamic Sentence Generator for Web/Desktop App (Tatoeba API + AI + Curated Spanish Dictionary)

const exampleCache = new Map();

// High frequency native Spanish words curated database
const CURATED_EXAMPLES = {
  // Family
  "tía": [
    { es: "Mi tía vive en Madrid y cocina muy rico.", ar: "عمتي/خالتي تعيش في مدريد وتطبخ طعاماً لذيذاً جداً." },
    { es: "Ayer fui al cine con mi tía favorita.", ar: "بالأمس ذهبت إلى السينما مع عمتي/خالتي المفضلة." },
    { es: "¿Cuándo viene tu tía de visita?", ar: "متى ستأتي عمتك/خالتك للزيارة؟" }
  ],
  "tío": [
    { es: "Mi tío trabaja como médico en el hospital.", ar: "عمي/خالي يعمل طبيباً في المستشفى." },
    { es: "Mi tío me regaló un libro interesante.", ar: "أهداني عمي/خالي كتاباً شيقاً." },
    { es: "Vamos a la casa de mi tío este fin de semana.", ar: "سنذهب إلى منزل عمي/خالي في نهاية هذا الأسبوع." }
  ],
  "madre": [
    { es: "Mi madre prepara el mejor café por la mañana.", ar: "أمي تعد أفضل قهوة في الصباح." },
    { es: "Quiero mucho a mi madre.", ar: "أنا أحب أمي كثيراً." },
    { es: "Mi madre habla tres idiomas perfectamente.", ar: "أمي تتحدث ثلاث لغات بطلاقة." }
  ],
  "padre": [
    { es: "Mi padre llega del trabajo por la tarde.", ar: "يعود أبي من العمل في المساء." },
    { es: "Aprendí a conducir con mi padre.", ar: "تعلمت القيادة مع أبي." },
    { es: "Mi padre lee el periódico todos los días.", ar: "يقرأ أبي الجريدة كل يوم." }
  ],
  "hermano": [
    { es: "Mi hermano mayor estudia en la universidad.", ar: "أخي الأكبر يدرس في الجامعة." },
    { es: "Juego al fútbol con mi hermano los domingos.", ar: "ألعب كرة القدم مع أخي أيام الأحد." },
    { es: "¿Tienes un hermano o una hermana?", ar: "هل لديك أخ أو أخت؟" }
  ],
  "hermana": [
    { es: "Mi hermana pequeña toca el piano muy bien.", ar: "أختي الصغيرة تعزف على البيانو بشكل ممتاز." },
    { es: "Salí de compras con mi hermana ayer.", ar: "خرجت للتسوق مع أختي بالأمس." },
    { es: "Mi hermana vive en otra ciudad bonita.", ar: "أختي تعيش في مدينة أخرى جميلة." }
  ],
  "abuelo": [
    { es: "Mi abuelo me cuenta historias increíbles del pasado.", ar: "جدي يروي لي قصصاً رائعة من الماضي." },
    { es: "Visito a mi abuelo todos los viernes.", ar: "أزور جدي كل يوم جمعة." },
    { es: "El abuelo tiene el pelo blanco y corto.", ar: "الجد لديه شعر أبيض وقصير." }
  ],
  "abuela": [
    { es: "La abuela siempre hace pasteles deliciosos.", ar: "الجدة دائماً تصنع كعكات لذيذة." },
    { es: "Mi abuela tiene un jardín lleno de flores.", ar: "جدتي لديها حديقة مليئة بالزهور." },
    { es: "Abrazo a mi abuela con mucho cariño.", ar: "أعانق جدتي بكل مودة وحب." }
  ],
  "hijo": [
    { es: "Mi hijo está aprendiendo a leer y escribir.", ar: "ابني يتعلم القراءة والكتابة." },
    { es: "El hijo de mi vecino es muy simpático.", ar: "ابن جاري لطيف جداً." },
    { es: "Paseo por el parque con mi hijo.", ar: "أتنزه في الحديقة مع ابني." }
  ],
  "hija": [
    { es: "Mi hija tiene diez años y le gusta pintar.", ar: "ابنتي تبلغ من العمر عشر سنوات وتحب الرسم." },
    { es: "Llevo a mi hija a la escuela cada mañana.", ar: "آخذ ابنتي إلى المدرسة كل صباح." },
    { es: "Mi hija sacó las mejores notas en la clase.", ar: "حصلت ابنتي على أعلى الدرجات في الفصل." }
  ],
  // Body Parts
  "oreja": [
    { es: "Me duele la oreja izquierda hoy.", ar: "تؤلمني أذني اليسرى اليوم." },
    { es: "Escucho el canto de los pájaros con atención.", ar: "أستمع لغناء الطيور باهتمام." },
    { es: "El médico me examinó la oreja con cuidado.", ar: "فحص الطبيب أذني بعناية." }
  ],
  "orejas": [
    { es: "El conejo tiene orejas muy largas y suaves.", ar: "الأرنب لديه أذنان طويلتان جداً وناعمتان." },
    { es: "Escucho música con mis dos orejas.", ar: "أستمع إلى الموسيقى بأذني الاثنتين." },
    { es: "Uso auriculares en las orejas para estudiar.", ar: "أستخدم سماعات في أذني للدراسة." }
  ],
  "pelo": [
    { es: "Ella tiene el pelo negro y muy brillante.", ar: "هي لديها شعر أسود ولامع جداً." },
    { es: "Necesito cortarme el pelo esta semana.", ar: "أحتاج إلى قص شعري هذا الأسبوع." },
    { es: "El viento le mueve el pelo suavemente.", ar: "الرياح تحرك شعرها بلطف." }
  ],
  "cabeza": [
    { es: "Me duele la cabeza después de un largo día.", ar: "يؤلمني رأسي بعد يوم عمل طويل." },
    { es: "Ponte un sombrero para proteger la cabeza del sol.", ar: "ضع قبعة لحماية رأسك من الشمس." },
    { es: "Tengo muchas ideas buenas en la cabeza.", ar: "لدي الكثير من الأفكار الجيدة في رأسي." }
  ],
  "ojo": [
    { es: "Me entró un poco de polvo en el ojo.", ar: "دخل بعض الغبار في عيني." },
    { es: "El médico me revisó el ojo derecho.", ar: "فحص الطبيب عيني اليمنى." },
    { es: "Cierra un ojo y mira la imagen.", ar: "أغلق عيناً واحدة وانظر إلى الصورة." }
  ],
  "ojos": [
    { es: "Ella tiene los ojos negros y muy bonitos.", ar: "لديها عينان سوداوان وجميلتان جداً." },
    { es: "Abre los ojos y mira la hermosa vista.", ar: "افتح عينيك وانظر إلى المنظر الجميل." },
    { es: "Cierra los ojos y descansa un momento.", ar: "أغلق عينيك واسترح للحظة." }
  ],
  "nariz": [
    { es: "Uso la nariz para respirar aire fresco.", ar: "أستخدم الأنف لتنفس الهواء النقي." },
    { es: "Tengo la nariz tapada por el resfriado.", ar: "أنفي مسدود بسبب نزلة البرد." },
    { es: "El perfume tiene un olor agradable para la nariz.", ar: "العطر له رائحة زكية ومحببة." }
  ],
  "boca": [
    { es: "El niño abre la boca para comer pan.", ar: "يفتح الطفل فمه ليأكل الخبز." },
    { es: "Abre la boca para que el dentista te revise.", ar: "افتح فمك لكي يفحصك طبيب الأسنان." },
    { es: "Siempre tiene una sonrisa bonita en la boca.", ar: "دائماً ما تعلو فمه ابتسامة جميلة." }
  ],
  "mano": [
    { es: "Lavo mis manos con agua tibia y jabón.", ar: "أغسل يدي بالماء الدافئ والصابون." },
    { es: "Dame la mano para cruzar la calle con cuidado.", ar: "أعطني يدك لنعبر الشارع بحذر." },
    { es: "Escribo notas rápidas con mi mano derecha.", ar: "أكتب ملاحظات سريعة بيدي اليمنى." }
  ],
  "pie": [
    { es: "Camino con mis pies sobre la arena fría del mar.", ar: "أمشي بقدمي على رمال البحر الباردة." },
    { es: "Me lastimé el pie jugando al fútbol ayer.", ar: "أصبت في قدمي أثناء لعب كرة القدم أمس." },
    { es: "Prefiero ir a pie porque el lugar está cerca.", ar: "أفضل الذهاب سيراً على الأقدام لأن المكان قريب." }
  ],
  "brazo": [
    { es: "Mi hermano tiene brazos fuertes por el gimnasio.", ar: "أخي لديه ذراعان قويتان بسبب الجيم." },
    { es: "Llevo las bolsas pesadas en el brazo.", ar: "أحمل الحقائب الثقيلة على ذراعي." },
    { es: "Me duele el brazo después de hacer ejercicio.", ar: "يؤلمني ذراعي بعد ممارسة الرياضة." }
  ],
  "pierna": [
    { es: "Ella tiene piernas largas para correr rápido.", ar: "لديها ساقان طويلتان للجري سريعاً." },
    { es: "Descanso las piernas después de caminar mucho.", ar: "أريح ساقي بعد المشي لفترة طويلة." },
    { es: "El jugador tiene mucha fuerza en la pierna.", ar: "اللاعب يمتلك قوة كبيرة في ساقه." }
  ],
  // Common Essentials
  "casa": [
    { es: "Mi casa está cerca de la estación de tren.", ar: "بيتي يقع بالقرب من محطة القطار." },
    { es: "Quiero comprar una casa con jardín grande.", ar: "أريد شراء منزل به حديقة كبيرة." },
    { es: "Hoy me quedo en casa para descansar.", ar: "اليوم سأبقى في المنزل لأرتاح." }
  ],
  "amigo": [
    { es: "Mi mejor amigo vive en otra ciudad bonita.", ar: "صديقي المقرب يعيش في مدينة أخرى جميلة." },
    { es: "Ayer me encontré con un viejo amigo.", ar: "بالأمس التقيت بصديق قديم." },
    { es: "Es maravilloso tener un amigo de confianza.", ar: "من الرائع أن تمتلك صديقاً موثوقاً." }
  ],
  "comida": [
    { es: "La comida española es muy deliciosa y variada.", ar: "الطعام الإسباني لذيذ ومتنوع جداً." },
    { es: "¿Qué comida quieres preparar para la cena?", ar: "ما هو الطعام الذي تريد إعداده للعشاء؟" },
    { es: "Disfrutamos de una comida fantástica juntos.", ar: "استمتعنا بوجبة طعام رائعة معاً." }
  ],
  "agua": [
    { es: "Bebo dos litros de agua todos los días.", ar: "أشرب لترين من الماء كل يوم." },
    { es: "¿Me puedes dar un vaso de agua fría, por favor?", ar: "هل يمكنك إعطائي كوب ماء بارد من فضلك؟" },
    { es: "El agua limpia es fundamental para la salud.", ar: "الماء النظيف أساسي جداً للصحة." }
  ],
  "libro": [
    { es: "Estoy leyendo un libro muy interesante ahora.", ar: "أنا أقرأ كتاباً شيقاً جداً الآن." },
    { es: "Compré este libro en la librería central.", ar: "اشتريت هذا الكتاب من المكتبة المركزية." },
    { es: "¿Cuál es tu libro favorito?", ar: "ما هو كتابك المفضل؟" }
  ],
  "trabajo": [
    { es: "Tengo mucho trabajo importante esta semana.", ar: "لدي الكثير من العمل المهم هذا الأسبوع." },
    { es: "Me gusta mi trabajo porque aprendo cosas nuevas.", ar: "أحب عملي لأنني أتعلم أشياء جديدة." },
    { es: "Terminé el trabajo a tiempo hoy.", ar: "أنهيت العمل في الوقت المحدد اليوم." }
  ],
  "tiempo": [
    { es: "Hoy hace muy buen tiempo en la ciudad.", ar: "الطقس جميل جداً اليوم في المدينة." },
    { es: "No tengo suficiente tiempo para terminar todo.", ar: "ليس لدي وقت كافٍ لإنهاء كل شيء." },
    { es: "Paso mucho tiempo practicando español.", ar: "أقضي وقتاً كبيراً في ممارسة اللغة الإسبانية." }
  ],
  "ciudad": [
    { es: "Esta ciudad es muy moderna y tranquila.", ar: "هذه المدينة حديثة جداً وهادئة." },
    { es: "Caminé por el centro histórico de la ciudad.", ar: "مشيت في المركز التاريخي للمدينة." },
    { es: "¿Te gustaría vivir en una ciudad grande?", ar: "هل ترغب في العيش في مدينة كبيرة؟" }
  ],
  "coche": [
    { es: "Mi coche está aparcado enfrente de la casa.", ar: "سيارتي متوقفة أمام المنزل." },
    { es: "Viajamos en coche hasta la costa el fin de semana.", ar: "سافرنا بالسيارة إلى الساحل في عطلة نهاية الأسبوع." },
    { es: "Necesito lavar el coche hoy por la tarde.", ar: "أحتاج لغسل السيارة اليوم بعد الظهر." }
  ]
};

// Fetch from Tatoeba API
async function fetchTatoebaExamples(queryWord) {
  try {
    const url = `https://tatoeba.org/en/api_v0/search?from=spa&to=ara&query=${encodeURIComponent(queryWord)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.results || data.results.length === 0) return null;

    const examples = [];
    for (const r of data.results) {
      const spText = r.text?.trim();
      const arTrans = r.translations?.[0]?.[0]?.text?.trim() || r.translations?.[0]?.text?.trim();
      if (spText && arTrans && spText.length < 120) {
        examples.push({ es: spText, ar: arTrans });
        if (examples.length >= 3) break;
      }
    }
    return examples.length > 0 ? examples : null;
  } catch (e) {
    console.warn("Tatoeba fetch failed:", e);
    return null;
  }
}

// Fetch from Groq AI API
async function fetchGroqExamples(apiKey, word, translation) {
  if (!apiKey || !apiKey.trim()) return null;
  const cleanKey = apiKey.match(/[\w.-]+/)?.[0] || apiKey.trim();

  const prompt = `أنت معلم لغة إسبانية. أريد 3 أمثلة حقيقية وبسيطة ومفيدة باللغة الإسبانية تستخدم الكلمة "${word}" (${translation}) في سياقات يومية واقعية ومختلفة، مع ترجمتها الدقيقة للغة العربية.
أرجع النتيجة بصيغة JSON فقط:
{
  "examples": [
    { "es": "جملة إسبانية طبيعية 1", "ar": "الترجمة العربية 1" },
    { "es": "جملة إسبانية طبيعية 2", "ar": "الترجمة العربية 2" },
    { "es": "جملة إسبانية طبيعية 3", "ar": "الترجمة العربية 3" }
  ]
}`;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${cleanKey}`
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.2
      }),
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) return null;
    const data = await response.json();
    let text = data.choices?.[0]?.message?.content || "";
    text = text.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(text);
    if (parsed.examples && Array.isArray(parsed.examples) && parsed.examples.length > 0) {
      return parsed.examples;
    }
    return null;
  } catch (e) {
    console.warn("Groq AI example fetch failed:", e);
    return null;
  }
}

// Smart context fallback when offline / no external API match
function getVariedFallbacks(word, translation) {
  const cleanEs = word.trim();
  const cleanAr = translation.trim();

  return [
    {
      es: `Hoy aprendí cómo usar "${cleanEs}" en una conversación real.`,
      ar: `اليوم تعلمت كيفية استخدام "${cleanAr}" في محادثة حقيقية.`
    },
    {
      es: `¿Podrías decirme qué significa "${cleanEs}" en este contexto?`,
      ar: `هل يمكنك أن تخبرني ماذا يعني "${cleanAr}" في هذا السياق؟`
    },
    {
      es: `Escucho la palabra "${cleanEs}" con frecuencia cuando hablan español.`,
      ar: `أسمع كلمة "${cleanAr}" كثيراً عندما يتحدثون الإسبانية.`
    }
  ];
}

/**
 * Main function to fetch or generate dynamic example sentences
 */
export async function getDynamicExamples(targetWord, targetTranslation) {
  if (!targetWord) return [];

  const rawClean = targetWord.replace(/[.,!?;:🔴]/g, '').trim();
  const firstWord = rawClean.split(/[\s/,;]+/)[0]?.toLowerCase() || rawClean.toLowerCase();
  const cacheKey = `${firstWord}_${targetTranslation}`;

  if (exampleCache.has(cacheKey)) {
    return exampleCache.get(cacheKey);
  }

  // 1. Check Curated Native Dictionary first
  if (CURATED_EXAMPLES[firstWord]) {
    const res = CURATED_EXAMPLES[firstWord];
    exampleCache.set(cacheKey, res);
    return res;
  }

  // 2. Check AI API if Key exists
  const groqKey = localStorage.getItem('repite_gemini_api_key') || localStorage.getItem('repite_groq_api_key');
  if (groqKey) {
    const aiResult = await fetchGroqExamples(groqKey, rawClean, targetTranslation);
    if (aiResult && aiResult.length > 0) {
      exampleCache.set(cacheKey, aiResult);
      return aiResult;
    }
  }

  // 3. Check Tatoeba Online Database
  const tatoebaResult = await fetchTatoebaExamples(firstWord);
  if (tatoebaResult && tatoebaResult.length > 0) {
    exampleCache.set(cacheKey, tatoebaResult);
    return tatoebaResult;
  }

  // 4. Fallback to smart natural conversational sentences
  const fallback = getVariedFallbacks(rawClean, targetTranslation);
  exampleCache.set(cacheKey, fallback);
  return fallback;
}
