# تفعيل «الدخول بحساب Google» داخل تطبيق أندرويد

التطبيق الآن يحتوي زر Google ومكوّن `@capacitor-firebase/authentication` (الذي يفتح Google في نافذة Custom Tab آمنة بدل WebView). ينقص شيء واحد لا يمكن إنشاؤه من داخل المشروع: **تسجيل تطبيق أندرويد في Firebase** وتنزيل `google-services.json`.

## القيم الجاهزة (لا تحتاج حسابها)

| الحقل | القيمة |
|---|---|
| Package name | `com.repite.conmigo` (تطبيق أندرويد مسجّل مسبقًا في مشروعك، أُعيد استخدامه) |
| SHA-1 (مفتاح التصحيح) | `3A:EC:24:A7:6A:86:EA:8D:07:E9:41:BF:E9:6C:78:F8:8A:56:1D:16` |
| SHA-256 (احتياط) | `9E:6B:F5:02:58:91:AE:58:20:E7:30:13:CE:78:40:DF:6D:7D:81:11:22:7F:2C:C6:9F:B5:48:7E:86:87:A4:FB` |
| Firebase project | `repite-conmigo` |

## الخطوات (دقيقتان)

1. افتح <https://console.firebase.google.com/project/repite-conmigo/settings/general>
2. انزل إلى **Your apps** → اضغط أيقونة **Android** (Add app).
3. **Android package name**: `com.repite.web` (بالضبط — هو `applicationId` في `app/build.gradle`).
4. App nickname: `Repite Conmigo Mobile` (اختياري).
5. **Debug signing certificate SHA-1**: الصق القيمة أعلاه.
6. اضغط **Register app** → **Download google-services.json**.
7. ضع الملف هنا بالضبط:

```
D:\MY DATA\MY APP\Repite Conmigo\web-app\android\app\google-services.json
```

8. أخبرني أن الملف جاهز — أنفّذ أنا:
   ```powershell
   cd "D:\MY DATA\MY APP\Repite Conmigo\web-app"
   npx cap sync android
   cd android; .\gradlew.bat assembleDebug
   ```
   وأعيد بناء الـ APK مع Google عاملًا.

## قبل ذلك: تأكيد مزوّد Google

Authentication → Sign-in method → **Google** يجب أن يكون **Enabled**.
(مشروعك يظهر مُفعّلًا بالفعل — تحقّقت عبر `createAuthUri` في Identity Toolkit.)

## لماذا لا يعمل بدون هذا الملف؟

`signInWithPopup` داخل WebView ممنوع من Google (`disallowed_useragent`)، والحل الرسمي هو
Google Sign-In SDK الأصلي، وهذا الـ SDK يقرأ `mobilesdk_app_id` ومعرّف OAuth الخاص
بالتطبيق (package + SHA-1) من `google-services.json`. بدون الملف لا يوجد معرّف أصلي،
فيظهر للمستخدم تنبيه «دخول Google يحتاج إضافة ملف google-services.json».

## بعد التفعيل

- زر Google في الشاشة الأولى سيعمل، وسيُنشئ/يدخل بحساب Gmail مباشرة.
- الجلسة تُحفظ في الجهاز وتبقى بعد إعادة التشغيل.
- التقدّم يُزامَن لنفس `uid` أينما دخلت.
- إن أضفت لاحقًا بناءً موقّعًا للنشر، أضف **SHA-1 الخاص بمفتاح الإصدار** أيضًا
  إلى نفس التطبيق في Firebase، وإلا سيفشل Google في نسخة الـ release.

