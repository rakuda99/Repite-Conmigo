# دروس الفيديو (Video Study)

قسم جديد في Repite Conmigo: كل فيديو من `D:\DTikTok_Learning` يصبح **درسًا** فيه:
شاهد الفيديو → المفردات → الجمل → تدريب (2) → اختبار (4) → نتيجة تتغيّر حالة الدرس.

## أين تظهر
- **زر «الفيديو» في شريط التنقل السفلي** (المسار `/videos`) — وأيضًا «المزيد» → دروس الفيديو.
- صفحة `src/pages/VideoStudyPage.jsx` تعرض العدد الكامل والإنجاز، وفلتر «يحتاج مراجعة».
- `src/ui/VideoStudySession.jsx`: الجلسة كاملة (فيديو + ترجمة عربية متزامنة + استئناف من أي سطر).

## البيانات
| المسار | المحتوى |
|---|---|
| `src/data/videoStudy/<clip-id>.json` | درس كامل: `title_es/title_ar`, `local_path`, `duration_sec`, `subtitles[{start_sec,end_sec,es,ar,target_words}]`, `vocabulary[{word,gender,plural,ar,phonetic_ar,pos}]`, `sentences`, `drills[2]`, `quiz[4: mcq/trap_fix/speaking]` |
| `public/assets/videos/tiktok/<clip-id>.mp4` | الفيديو مقصوص على منطقة الكرتون 720×≈406 (H.264/AAC) — 48.6 MB لكل الـ36 |
| `src/logic/videoStudy.js` | التقدّم في `localStorage` (`repite_video_study_v1`): `lastScore`, `isCompleted`, `needsReview` تلقائيًا عند **< 75%** |
| `tools/video-study/` | خط الإنتاج: `encode-study-videos.cjs` · `build-study.cjs` · `fill-missing.cjs` · `import-videos.cjs` |

## إضافة فيديو جديد (مستقبلًا)
1. ضع الفيديو في `D:\DTikTok_Learning` ويحتوي اسمه على المعرّف بين قوسين مربّعين: `... [123456789].mp4`.
2. شغّل:
```powershell
cd "D:\MY DATA\MY APP\Repite Conmigo"
node web-app\tools\video-study\import-videos.cjs
```
   - يضغط الفيديو إلى `public/assets/videos/tiktok/<id>.mp4`.
   - يستعمل ملف الترجمة `.srt` المجاور إن وُجد، وإلا يشغّل **whisper.cpp المحلي** (ggml-base) لاستخراج النص.
   - يولّد درسًا كاملًا (ترجمة عربية، مفردات، تدريبان، اختبار من 4 أسئلة) عبر Groq (الكاش يحتفظ بالمُنجز، ويعيد المحاولة عند 429).
   - إن فشل الذكاء الاصطناعي، `fill-missing.cjs` يضمن وجود مفردات وتدريبين واختبار من 4 أسئلة (توليد آلي من النص).
3. أعد البناء:
```powershell
cd web-app; npm run build; npx cap sync android
```
عندئذ يظهر الفيديو تلقائيًا في «دروس الفيديو» (الصفحة تقرأ المجلد بـ `import.meta.glob`).

## ملاحظات
- الفيديوهات الأصلية فيها ترجمة إسبانية/إنجليزية محروقة؛ التطبيق يعرض فوقها **الترجمة العربية فقط** لكل سطر.
- التقدّم و«يحتاج مراجعة» مستقلان عن الخرائط البصرية (مفاتيح تخزين منفصلة).
- اختبار التحقق: `scratch/ui-review/video-study-test.cjs` — 11/11.

## تحديث العرض (2026-12-21)
- الفيديوهات تُقصّ على منطقة الكرتون (720×≈406) وتُعرض **بعرض الشاشة كاملًا** (16:9) — المحتوى أكبر بكثير.
- رأس الجلسة اختُصر إلى سطر صغير (عنوان + المرحلة/المدة + زر الإغلاق) وأُزيلت شرائح الخطوات.
- أزرار تشغيل/إيقاف، شريط تقدّم، ووقت أسفل الفيديو (بدل عناصر التحكم الأصلية التي كانت تغطي الترجمة).
- الاختبار: ideo-study-test 11/11.


- أُعيدت أزرار المراحل (الفيديو · المفردات · الجمل · تدريب · اختبار) كأزرار صغيرة (22px) قابلة للتنقل أعلى الفيديو.


