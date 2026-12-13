# خريطة الاعتماديات (٤٩٩)

```
index.html
├── style.css
├── js/math.js        ← مصفوفات (مفيش اعتماديات)
├── js/gl.js          ← WebGL helpers
├── js/shapes.js      ← أشكال (بتستخدم math)
├── js/light.js       ← الشمس والظل (بتستخدم math)
├── js/scenes.js      ← المشاهد الـ١١ (بتستخدم shapes + light)
├── js/camera.js      ← الكاميرا (بتستخدم math)
├── js/data.js        ← محتوى ١١ مكان
├── js/qr.js          ← مولّد QR
├── js/i18n.js        ← قاموس إنجليزي + فصحى
├── js/search.js      ← تطبيع عربي وتصحيح إملائي
├── js/egypt-map.js   ← خريطة SVG
├── js/plan.js        ← الخطة (بتستخدم data + qr + search)
├── js/auth.js        ← الدخول الديمو
└── js/main.js        ← الحلقة والربط (بتستخدم كل اللي فوق)

places.html → places.js (٩١٥) + search.js + places-ui.js + egypt-map.js
place/*.html → مولّدة بـ scripts/build-places.mjs
login.html → auth.js
dashboard.html → auth.js
```

## قاعدة الاعتماد

مفيش ملف بيعتمد على `main.js`. الملفات المستقلة (math, gl, shapes, light, data, qr, i18n, search, auth) ممكن تتحمّل لوحدها في اختبار أو صفحة تانية.
