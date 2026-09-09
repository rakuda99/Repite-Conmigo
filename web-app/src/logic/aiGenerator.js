export const generateVerbDetails = async (apiKey, verb) => {
  if (!apiKey || !apiKey.trim()) {
    throw new Error("API Key is missing");
  }
  const match = apiKey.match(/[\w.-]+/);
  const cleanKey = match ? match[0] : apiKey.trim();

  const url = "https://api.groq.com/openai/v1/chat/completions";

  const prompt = `أنت معلم لغة إسبانية خبير. أريد تصريف الفعل الإسباني "${verb}" أو ما يقابله بالإسبانية إذا كان باللغة العربية.
استخدم ضمير المتكلم المفرد (Yo) لجميع التصريفات.
قم بإرجاع النتيجة بصيغة JSON فقط بدون أي نصوص أخرى.
يجب أن يكون الـ JSON بهذا التنسيق الدقيق:
{
  "infinitive_meaning": "معنى الفعل في المصدر بالعربية",
  "past": "تصريف الفعل في الماضي (Yo)",
  "past_meaning": "معنى تصريف الماضي بالعربية",
  "present": "تصريف الفعل في الحاضر (Yo)",
  "present_meaning": "معنى تصريف الحاضر بالعربية",
  "future": "تصريف الفعل في المستقبل (Yo)",
  "future_meaning": "معنى تصريف المستقبل بالعربية",
  "sentences": [
    { "sentence": "جملة بسيطة باستخدام المصدر", "translation": "ترجمة الجملة للعربية" },
    { "sentence": "جملة بسيطة باستخدام الماضي", "translation": "ترجمة الجملة للعربية" },
    { "sentence": "جملة بسيطة باستخدام الحاضر", "translation": "ترجمة الجملة للعربية" },
    { "sentence": "جملة بسيطة باستخدام المستقبل", "translation": "ترجمة الجملة للعربية" }
  ]
}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${cleanKey}`
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are a JSON generating Spanish tutor. Always return perfectly formatted JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        throw new Error("مفتاح Groq API غير صحيح. يرجى التأكد من نسخه بالكامل.");
      }
      throw new Error(`Groq API Error: ${response.status} - Details: ${errorText}`);
    }

    const data = await response.json();
    let textResponse = data.choices[0].message.content;

    // Clean up markdown code blocks if any
    textResponse = textResponse.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();

    const result = JSON.parse(textResponse);
    return result;

  } catch (error) {
    console.error("Error generating verb:", error);
    throw error;
  }
};
