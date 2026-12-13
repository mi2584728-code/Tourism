/* measure-cls.mjs — بيقيس CLS (انزياح التصميم) وLCP لكل صفحة رئيسية في
   كروم حقيقي (٨٧٧). بيشغّل سيرفر محلي وكروم لوحده، وبعدين بيطبع الجدول.
   التشغيل: node scripts/measure-cls.mjs */
import { spawn } from 'node:child_process';

const PORT = 8261;
const DEBUG_PORT = 9421;
/* --3g بيمشي على شبكة 3G بطيئة (٤٠٠ ك.ب/ث و٤٠٠ms تأخير) عشان نشوف
   سرعة التحميل الحقيقية (٨٨٣). */
const SLOW = process.argv.includes('--3g');
/* الافتراضي: قياس الموقع المنشور (Pages بيضغط gzip) — ده الرقم اللي بيفرق.
   --local-nogzip بيقيس سيرفر محلي مش بيضغط، وأرقامه أسوأ ٤-٥ مرات، فمش
   بيمثل النشر. */
const LIVE = !process.argv.includes('--local-nogzip');
const BASE = LIVE ? 'https://mi2584728-code.github.io/Tourism/' : 'http://127.0.0.1:' + PORT + '/';
const PAGES = ['index.html', 'places.html', 'trips.html', 'brief.html', 'place/Q1004589.html', 'gov/cairo.html'];

const server = LIVE ? null : spawn('python3', ['-m', 'http.server', String(PORT)], { stdio: 'ignore' });
const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
  '--remote-debugging-port=' + DEBUG_PORT, '--window-size=390,844', 'about:blank'
], { stdio: 'ignore' });

const sleep = function (ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

async function run() {
  await sleep(3500);
  const target = await (await fetch('http://127.0.0.1:' + DEBUG_PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = function (method, params) {
    return new Promise(function (resolve) {
      const messageId = ++id;
      pending.set(messageId, resolve);
      ws.send(JSON.stringify({ id: messageId, method: method, params: params || {} }));
    });
  };
  ws.addEventListener('message', function (event) {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result);
      pending.delete(message.id);
    }
  });
  await new Promise(function (resolve) { ws.addEventListener('open', resolve); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  if (SLOW) {
    await send('Network.enable');
    await send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 400,
      downloadThroughput: (400 * 1024) / 8,
      uploadThroughput: (400 * 1024) / 8
    });
  }

  /* المراقب بيتحط قبل أي سكربت في الصفحة، عشان يقيس من أول لحظة. */
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__cls = 0; window.__lcp = 0;
      try {
        new PerformanceObserver(function (list) {
          list.getEntries().forEach(function (entry) {
            if (!entry.hadRecentInput) { window.__cls += entry.value; }
          });
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(function (list) {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
      window.__lcp = last.startTime;
      window.__lcpEl = last.element
        ? last.element.tagName.toLowerCase() +
          (typeof last.element.className === 'string' && last.element.className
            ? '.' + last.element.className.split(' ')[0] : '') +
          (last.element.currentSrc ? ' (' + last.element.currentSrc.split('/').slice(-1)[0] + ')' : '')
        : 'نص';
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      } catch (error) { /* متصفح قديم */ }`
  });

  for (const page of PAGES) {
    await send('Page.navigate', { url: BASE + page + (LIVE ? '?cb=' + Date.now() : '') });
    /* على 3G بنستنى أطول عشان أكبر عنصر يترسم ويتقاس. */
    await sleep(SLOW ? 7000 : 3100);
    const result = await send('Runtime.evaluate', {
      expression: 'JSON.stringify({ cls: Math.round(window.__cls * 1000) / 1000, lcp: Math.round(window.__lcp), el: window.__lcpEl || "نص" })',
      returnByValue: true
    });
    const values = JSON.parse(result.result.value);
    const verdict = values.cls <= 0.05 ? '✓' : values.cls <= 0.1 ? '!' : '✗';
    /* على 3G المهم إن الصفحة تبقى قابلة للقراءة في أقل من ٣ ثواني. */
    const slowVerdict = values.lcp <= 3000 ? '✓' : values.lcp <= 5000 ? '!' : '✗';
    console.log((SLOW ? slowVerdict : verdict) + ' ' + page + ' · CLS ' + values.cls +
      ' · LCP ' + values.lcp + 'ms' + (SLOW ? ' (3G)' : '') + ' · أكبر عنصر: ' + values.el);
  }
  ws.close();
}

if (!LIVE) {
  console.warn('تحذير: بتقيس سيرفر محلي مش بيضغط gzip — الأرقام دي أسوأ من الموقع الحقيقي.');
}

run().catch(function (error) {
  console.error(error.message);
}).finally(function () {
  chrome.kill();
  if (server) { server.kill(); }
});
