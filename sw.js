/* ==========================================================================
   sw.js — Service Worker بسيط: بيخلي الموقع يفتح من غير نت بعد أول زيارة.
   - الملفات الأساسية (الصفحة، الستايل، السكربتات) بتتحفظ أول ما يتثبت.
   - أي طلب تاني (صور وصفحات معالم) بيتحفظ أول ما يفتح، وبعدها بييجي من الكاش.
   ========================================================================== */

const CACHE_NAME = 'misr360-v4';
const SHELL = [
  './',
  'index.html',
  'experience.html',
  'places.html',
  'trips.html',
  'first-time.html',
  'gov/cairo.html', 'gov/giza.html', 'gov/luxor.html', 'gov/aswan.html', 'gov/red-sea.html',
  'gov/sinai.html', 'gov/fayoum.html', 'gov/matrouh.html', 'gov/new-valley.html',
  'css/gov.css',
  'login.html',
  'privacy.html',
  'credits.html',
  'offline.html',
  'css/site.css',
  'css/fonts.css',
  'style.css',
  'manifest.webmanifest',
  'js/math.js', 'js/gl.js', 'js/shapes.js', 'js/scenes.js', 'js/light.js',
  'js/data.js', 'js/camera.js', 'js/plan.js', 'js/main.js',
  'js/places.js', 'js/egypt-map.js', 'js/places-ui.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE_NAME;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) {
    return;
  }
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) {
        return cached;
      }
      return fetch(request).then(function (response) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(request, copy);
        });
        return response;
      }).catch(function () {
        // لو مفيش نت والصفحة مش محفوظة، بنوري صفحة الأوفلاين
        if (request.mode === 'navigate') {
          return caches.match('offline.html');
        }
        return new Response('', { status: 504 });
      });
    })
  );
});

// رسالة من الصفحة: خلّي النسخة الجديدة تاخد مكان القديمة على طول (٢٩٩)
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
