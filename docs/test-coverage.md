# تغطية الاختبارات (٤٩١)

## اللي بيتغطى آليًا

| المنطقة | الاختبارات | الملف |
| --- | --- | --- |
| المشاهد الـ١١ (فتح كل مشهد) | `testScenes` | `js/tests.js` |
| بيانات كل مكان (ساعات/تذكرة/إحداثيات) | `testData` | `js/tests.js` |
| الظل والدمج والتفصيل | `testShadow`, `testMerge`, `testDetailLevels` | `js/tests.js` |
| الخطة (توزيع، ميزانية، CSV، QR، استيراد) | `testPrintSheet`, `testCsv`, `testPlanExtras`, `testDistribute` | `js/tests.js` |
| البحث والتطبيع والتصحيح الإملائي | `testPlanSearchLanguage` | `js/tests.js` |
| اللغة والفصحى/العامية | `testLanguage`, `testPlanSearchLanguage` | `js/tests.js` |
| الدخول الديمو والصلاحيات | `testDemoAuth` | `js/tests.js` |
| الإتاحة (كيبورد، تباين، وصف صوتي) | `testA11y`, `testContrastMode`, `testSpeech` | `js/tests.js` |
| الأوفلاين والزيارات | `testVisitedAndOffline` | `js/tests.js` |
| الأداء (أول محتوى، زمن DOM) | `testFirstPaint` | `js/tests.js` |
| ٩١٥ صفحة معلم (صور، تراخيص، عنوان) | `scripts/test-data.mjs` | سكربت |
| اللينكات الداخلية والخارجية | `scripts/check-links.mjs` | سكربت |
| تباين الألوان حسب WCAG | `scripts/check-contrast.mjs` | سكربت |
| مواضع innerHTML للمراجعة | `scripts/check-innerhtml.mjs` | سكربت |

## اللي مش مغطى آليًا

- قارئ شاشة حقيقي، سفاري/فايرفوكس، أجهزة ضعيفة: محتاجة جهاز.
- تحميل الأوفلاين الكامل: `caches` API بيتعلّق في المتصفح بلا واجهة، محتاج تجربة يدوية.
- المشاهد بصريًا: بيتأكد يدوي بلقطات الشاشة.
