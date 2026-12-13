/* ==========================================================================
   auth.js — دخول ديمو (للعرض والدفاع، مش حسابات حقيقية).
   الفكرة: قايمة حسابات وهمية في الكود، والدخول بيتحقق منها في المتصفح،
   والجلسة بتتحفظ في localStorage. مفيش سيرفر ولا بيانات حقيقية وراها.
   ========================================================================== */

const DEMO_USERS = [
  {
    email: 'admin@demo.misr360',
    password: 'demo1234',
    role: 'admin',
    name: 'مدير النظام',
    perms: 'كل الصفحات + إدارة المحتوى + التقارير + حذف البيانات'
  },
  {
    email: 'editor@demo.misr360',
    password: 'demo1234',
    role: 'editor',
    name: 'مدير المحتوى',
    perms: 'تعديل بيانات المعالم والصور + مراجعة الأسعار'
  },
  {
    email: 'guide@demo.misr360',
    password: 'demo1234',
    role: 'guide',
    name: 'مرشد سياحي',
    perms: 'خطط الرحلات + جدول اليوم + بيانات الأماكن'
  },
  {
    email: 'visitor@demo.misr360',
    password: 'demo1234',
    role: 'visitor',
    name: 'زائر',
    perms: 'المشاهد الثلاثية + خطة الرحلة + البحث'
  }
];

const SESSION_KEY = 'misr360.demoUser';

/* الدخول: بنقارن الإيميل والباسورد بقايمة الحسابات الوهمية. */
function demoLogin(email, password) {
  const user = DEMO_USERS.filter(function (row) {
    return row.email === email.trim().toLowerCase() && row.password === password;
  })[0];
  if (!user) {
    return null;
  }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      email: user.email,
      role: user.role,
      name: user.name
    }));
  } catch (error) {
    // التخزين ممكن يكون مقفول
  }
  return user;
}

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch (error) {
    return null;
  }
}

function demoLogout() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    // مفيش حاجة نعملها
  }
}

/* الصلاحيات: كل دور بيشوف حاجات معينة في لوحة التحكم. */
const ROLE_SECTIONS = {
  admin: ['stats', 'content', 'plans', 'guide', 'account'],
  editor: ['content', 'stats'],
  guide: ['plans', 'guide'],
  visitor: ['plans']
};
