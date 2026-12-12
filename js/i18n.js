/* ==========================================================================
   i18n.js — النسخة الإنجليزية (٣١).
   الفكرة: قاموس بسيط من النص العربي للإنجليزي، وبيمشي على نصوص الصفحة
   ويبدّلها من غير ما نغيّر الـHTML، ويرجّعها زي ما كانت لما نرجع عربي.
   ========================================================================== */

const I18N = {
  'كل المعالم': 'All places',
  'خطة رحلتك': 'Your plan',
  'خيارات': 'Options',
  'مصر': 'Egypt',
  'تجربة سياحية ثلاثية الأبعاد': '3D tourism experience',
  'الأماكن': 'Places',
  'وضع المشي': 'Walk mode',
  'إعادة الضبط': 'Reset view',
  'جولة تلقائية': 'Auto tour',
  'زيارة سريعة': 'Quick visit',
  'زاوية منخفضة': 'Low angle',
  'الوقت: تلقائي': 'Time: auto',
  'مقارنة': 'Compare',
  'مقارنة مع': 'Compare with',
  'التفاصيل': 'Details',
  'معلومات عملية': 'Practical info',
  'التذكرة': 'Ticket',
  'المواعيد': 'Opening hours',
  'أقرب مطار': 'Nearest airport',
  'أقرب محطة': 'Nearest station',
  'المصادر': 'Sources',
  'الوصف الطويل': 'Full description',
  'بعد كده زور': 'Visit next',
  'أكل قريب': 'Food nearby',
  'المواصلات': 'Transport',
  'المكان في التاريخ': 'History timeline',
  'قاموس مصطلحات سياحية': 'Tourism glossary',
  'نصيحة:': 'Tip:',
  'صفحة المعلم الكاملة': 'Full place page',
  'كل معالم مصر': 'All Egypt places',
  'شارك لينك المكان': 'Share place link',
  'شارك كارت المكان كصورة': 'Share place card',
  'اقرا التفاصيل بصوت عالي': 'Read details aloud',
  'وقّف القراءة': 'Stop reading',
  'خيارات': 'Options',
  'فيديو تعريفي (٣٠ ثانية)': 'Intro video (30s)',
  'ملء الشاشة': 'Fullscreen',
  'وضع التصوير (إخفاء الواجهة)': 'Photo mode (hide UI)',
  'تباين عالي': 'High contrast',
  'خط أكبر': 'Larger text',
  'وضع الإثبات (أرقام الأداء)': 'Proof mode (performance)',
  'الظل: مفتوح': 'Shadows: on',
  'الظل: مقفول': 'Shadows: off',
  'ماء متحرك: مفتوح': 'Water: on',
  'ماء متحرك: مقفول': 'Water: off',
  'تفاصيل أعلى': 'Detail: high',
  'تفاصيل أقل (جهاز ضعيف)': 'Detail: low',
  'حمّل للأوفلاين': 'Save for offline',
  'صورة من المشهد (PNG)': 'Scene snapshot (PNG)',
  'حالة الأوفلاين (إيه المحفوظ)': 'Offline status',
  'امسح البيانات المحفوظة': 'Clear saved data',
  'إزاي تستخدم الموقع': 'How to use',
  'ساهم': 'Contribute',
  'الخصوصية والشروط': 'Privacy & terms',
  'حقوق الصور': 'Photo credits',
  'إيه الجديد': 'What is new',
  'خطة جاهزة': 'Ready-made plan',
  'عدد الأيام': 'Days',
  'بالغين': 'Adults',
  'أطفال': 'Children',
  'فئة التذاكر': 'Ticket category',
  'مصري': 'Egyptian',
  'أجنبي': 'Foreign',
  'اعمل الخطة': 'Build the plan',
  'اسم الخطة': 'Plan name',
  'اطبع الخطة': 'Print plan',
  'صفحة واحدة': 'One page',
  'أضف للتقويم': 'Add to calendar',
  'لينك المشاركة': 'Share link',
  'نص واتساب': 'WhatsApp text',
  'حفظ الخطة': 'Save plan',
  'تصدير CSV': 'Export CSV',
  'استورد من لينك': 'Import from link',
  'اقترح مكان قريب': 'Suggest nearby',
  'ماذا تحمل': 'What to pack',
  'بداية الرحلة': 'Start date',
  'الميزانية التقديرية': 'Estimated budget',
  'الإجمالي': 'Total',
  'اليوم الأول': 'Day one',
  'اليوم التاني': 'Day two',
  'اليوم التالت': 'Day three',
  'بنجهّز المشهد…': 'Preparing the scene…',
  'تمام': 'OK',
  'تخطي للمحتوى': 'Skip to content',
  '٣ أيام': '3 days',
  '٥ أيام': '5 days',
  '٧ أيام': '7 days'
};

const i18nState = { lang: 'ar' };
const i18nOriginal = new Map();

/* بنبدّل نصوص العناصر اللي ليها ترجمة، وبنحفظ الأصل عشان نرجّعه. */
function translateTree(root, dictionary) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: function (node) {
      const parent = node.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode);
  }

  nodes.forEach(function (node) {
    const text = node.nodeValue.trim();
    if (!dictionary[text]) {
      return;
    }
    if (!i18nOriginal.has(node)) {
      i18nOriginal.set(node, node.nodeValue);
    }
    node.nodeValue = node.nodeValue.replace(text, dictionary[text]);
  });

  root.querySelectorAll('[placeholder], [aria-label], [title]').forEach(function (element) {
    ['placeholder', 'aria-label', 'title'].forEach(function (attribute) {
      const value = element.getAttribute(attribute);
      if (value && dictionary[value.trim()]) {
        const storeKey = 'data-i18n-' + attribute;
        if (!element.getAttribute(storeKey)) {
          element.setAttribute(storeKey, value);
        }
        element.setAttribute(attribute, dictionary[value.trim()]);
      }
    });
  });
}

function restoreArabic() {
  i18nOriginal.forEach(function (original, node) {
    node.nodeValue = original;
  });
  i18nOriginal.clear();
  document.querySelectorAll('[data-i18n-placeholder], [data-i18n-aria-label], [data-i18n-title]').forEach(function (element) {
    ['placeholder', 'aria-label', 'title'].forEach(function (attribute) {
      const stored = element.getAttribute('data-i18n-' + attribute);
      if (stored) {
        element.setAttribute(attribute, stored);
      }
    });
  });
}

function applyLanguage(lang) {
  i18nState.lang = lang;
  const isEnglish = lang === 'en';

  document.documentElement.lang = isEnglish ? 'en' : 'ar';
  document.documentElement.dir = isEnglish ? 'ltr' : 'rtl';
  document.body.classList.toggle('lang-en', isEnglish);

  if (isEnglish) {
    translateTree(document.body, I18N);
  } else {
    restoreArabic();
  }

  try {
    localStorage.setItem('misr360.lang', lang);
  } catch (error) {
    // التخزين ممكن يكون مقفول
  }

  /* إعادة رسم اللوحة والتبويبات عشان الأسماء والوصف يتحوّلوا للغة الجديدة. */
  if (typeof renderInfo === 'function' && typeof state !== 'undefined' && state.landmark) {
    renderInfo();
    renderTabs();
    if (isEnglish) {
      translateTree(document.body, I18N);
    }
  }

  const button = document.querySelector('[data-act="lang"]');
  if (button) {
    button.textContent = isEnglish ? 'العربية' : 'English';
    button.setAttribute('aria-pressed', isEnglish ? 'true' : 'false');
  }
}

function loadLanguage() {
  let saved = 'ar';
  try {
    saved = localStorage.getItem('misr360.lang') || 'ar';
  } catch (error) {
    saved = 'ar';
  }
  if (saved === 'en') {
    applyLanguage('en');
  }
}
