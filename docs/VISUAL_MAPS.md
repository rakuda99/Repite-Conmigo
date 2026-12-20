# الخرائط البصرية (Visual Maps) — التنفيذ

**الحالة:** P0 + P1 منفّذة على التطبيق الرسمي (web-app) + دفعة المحتوى الأولى A1/A2.

## ما أُضيف

| الملف | الدور |
|---|---|
| `docs/schemas/visual_map.schema.json` | عقد الخريطة (JSON Schema 2020-12): rule/examples[3–4]/learner_trap/quick_tip_ar/practice_sentence/review/quiz |
| `validate_maps.py` | مدقّق بايثون للعقد + تقرير التغطية بالمستويات |
| `web-app/tools/maps/validate-maps.cjs` | نفس التدقيق من Node (`node web-app/tools/maps/validate-maps.cjs`) |
| `web-app/tools/maps/generate-maps.cjs` | يحوّل منهج A1/A2 إلى خرائط + يسأل Groq عن (المصيدة، النصيحة، الاختبار) |
| `web-app/src/data/maps/maps.json` | **128 خريطة** (A1: 48 · A2: 80) — كلها تجتاز العقد |
| `web-app/src/logic/maps.js` | تقدّم الخرائط في localStorage: `lastScore / isCompleted / needsReview` (تُرفع تلقائيًا عند < 75%) |
| `web-app/src/pages/MapsPage.jsx` | صفحة الخرائط: تصفية بالمستوى، شريط التقدّم، «إعادة الأخطاء فقط» |
| `web-app/src/ui/MapSession.jsx` | جلسة الخريطة: قاعدة → أمثلة → مصيدة → نصيحة → جملة تدريب → مراجعة (نقاط + تذكّر) → اختبار (mcq + trap_fix + speaking) → نتيجة |
| `web-app/src/ui/PronounceButton.jsx` | صار يُرجع الدرجة (`onResult`) ليربط سؤال `speaking` بمحرّك النطق ويشترط `min_score ≥ 80` |
| `super_factory.py` | نقطة جديدة `/api/save-maps` ترفض أي دفعة لا تجتاز العقد |
| `App.jsx` + `MorePage.jsx` | مسار `/maps` ومدخل «الخرائط البصرية» |

## التغطية الحالية

| المستوى | الهدف | الموجود | الحالة |
|---|---|---|---|
| A1 | 80–100 | 48 (منها 3 «Absolute Zero & Survival Basics») | ⚠️ ناقص (يحتاج ~32 خريطة) |
| A2 | 100–120 | 80 | ⚠️ ناقص (يحتاج ~20) |
| B1 | 120–140 | 0 | ❌ |
| B2 | 100–120 | 0 | ❌ |
| C1 | 80–100 | 0 | ❌ |

## ملاحظات
- 95 من 125 خريطة حقولها (المصيدة/النصيحة/الاختبار) من Groq؛ 30 استخدمت توليدًا آليًا احتياطيًا (صالح للعقد لكن أقل جودة) — يمكن إعادة توليدها بـ `node web-app/tools/maps/generate-maps.cjs` (الكاش يحتفظ بالمُنجز).
- الحقول المستخرجة من المنهج: `rule` من `unit.grammar`، الأمثلة من المفردات/أمثلة القاعدة، المراجعة من القواعد والمفردات.
- الاختبار: `scratch/ui-review/maps-test.cjs` — 12/12 (فتح الصفحة · المراحل · الأنواع الثلاثة · النتيجة 67% · needsReview · إعادة الأخطاء فقط).

## إضافة 2026-12-20 (Absolute Zero)
- 3 خرائط جديدة: map_a1_001 (el/la) · map_a1_002 (ser/estar) · map_a1_003 (التحيات والتعريف) — track survival («أساسيات البقاء»)، أُضيفت بترتيب 46–48 في A1.
- المجموع: **128 خريطة** (A1: 48 · A2: 80). اختبار scratch/ui-review/survival-maps-test.cjs: الخريطة تُفتح، الاختبار mcq>mcq>trap_fix>trap_fix>speaking، النتيجة 80%.

