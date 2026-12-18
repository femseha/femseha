#!/usr/bin/env node

process.env.VITE_SSR_VERIFY = 'true';
/**
 * اختبار عرض فعلي لكل مسارات الموقع عبر Vite SSR loader.
 * يرصد أي انهيار (crash) في مكوّنات الصفحات قبل النشر.
 * المسارات تُشتق من مصدر المقالات الفعلي في src/data/articles.ts،
 * بما في ذلك المقالات المضافة عبر جميع دفعات SEO والـoverrides.
 * التشغيل: node scripts/ssr-verify.mjs
 */
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error'
});

let failures = 0;
const { renderRoute } = await server.ssrLoadModule('/scripts/ssr-entry.tsx');
const { articles } = await server.ssrLoadModule('/src/data/articles.ts');
const articleRoutes = articles.map((article) => `/articles/${article.slug}`);

const ROUTES = [
  '/',
  '/articles',
  '/cytotec-saudi-arabia',
  '/abortion-pills-saudi-arabia',
  '/misoprostol',
  '/products',
  '/order',
  '/delivery',
  '/pharmacies',
  '/cytotec-uae',
  '/cytotec-kuwait',
  '/cytotec-bahrain',
  '/cytotec-qatar',
  '/cytotec-oman',
  '/cytotec-riyadh',
  '/cytotec-jeddah',
  '/cytotec-makkah',
  '/cytotec-madinah',
  '/cytotec-dammam',
  '/cytotec-khobar',
  '/cytotec-taif',
  '/cytotec-tabuk',
  '/cytotec-abha',
  '/cytotec-jazan',
  '/cytotec-buraydah',
  '/cytotec-ahsa',
  '/cytotec-khamis-mushait',
  '/cytotec-qatif',
  '/cytotec-hail',
  '/cytotec-najran',
  '/cytotec-al-baha',
  '/cytotec-sakaka',
  '/cytotec-arar',
  '/privacy',
  '/terms',
  '/sales-policy',
  '/delivery-policy',
  ...articleRoutes,
  '/مقال-غير-موجود-اختبار',
  '/doctor',
  '/consultation',
  '/medical-disclaimer',
  '/admin',
  '/صفحة-غير-موجودة'
];

for (const route of ROUTES) {
  try {
    const html = renderRoute(route);
    const ok = typeof html === 'string' && html.length > 400;
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${route}  (${html.length} محارف)`);
  } catch (e) {
    failures++;
    console.log(`ERROR ${route}  →  ${e.message}`);
  }
}

// فحوصات محتوى أساسية متوافقة مع النصوص الحالية، دون ربط الاختبار بعبارات قديمة.
const home = renderRoute('/');
const checks = [
  ['الصفحة الرئيسية تعرض اسم المنصة', home.includes('سايتوتك في السعودية | دليل صحة المرأة الخليجية')],
  ['الصفحة الرئيسية تعرض المقالات', home.includes('/articles')],
  ['الصفحة الرئيسية تعرض محور سايتوتك السعودي', home.includes('سايتوتك في السعودية')],
  ['روابط المقالات موجودة', home.includes('/cytotec-saudi-arabia')]
];
const articlesPage = renderRoute('/articles');
checks.push(['صفحة الأدلة تعرض عنوان المكتبة', articlesPage.includes('المقالات والأدلة الطبية لصحة المرأة')]);
checks.push(['صفحة الأدلة تعرض شارة المكتبة', articlesPage.includes('مكتبة طبية بإشراف طبي')]);

const targetArticle = articles.find((item) => item.slug === 'cytotec-misoprostol-saudi-riyadh-guide');
const article = renderRoute('/cytotec-saudi-arabia');
checks.push(['صفحة السعودية المحورية تعرض العنوان', article.includes('سايتوتك في السعودية')]);
checks.push(['الصفحة المحورية تعرض تنبيه السلامة الطبية', article.includes('المحتوى الطبي للتثقيف العام')]);
checks.push(['الصفحة المحورية تعرض الاستشارات', article.includes('الاستشارات الطبية')]);
checks.push(['الصفحة المحورية تعرض الروابط الداخلية', article.includes('استكشف المحاور المرتبطة')]);
const qatarPage = renderRoute('/cytotec-qatar');
checks.push(['صفحة قطر تعرض عنوانها الوطني المستقل', qatarPage.includes('معلومات سايتوتك وميزوبروستول في قطر')]);
const omanPage = renderRoute('/cytotec-oman');
checks.push(['صفحة عُمان تعرض عنوانها الوطني المستقل', omanPage.includes('معلومات سايتوتك وميزوبروستول في عُمان')]);
const riyadhPage = renderRoute('/cytotec-riyadh');
checks.push(['صفحة المدينة تعرض H1 وH2 وH3 وH4', riyadhPage.includes('<h1') && riyadhPage.includes('<h2') && riyadhPage.includes('<h3') && riyadhPage.includes('<h4')]);
for (const [countryPath, countryName] of [
  ['/cytotec-saudi-arabia', 'السعودية'],
  ['/cytotec-uae', 'الإمارات'],
  ['/cytotec-kuwait', 'الكويت'],
  ['/cytotec-qatar', 'قطر'],
  ['/cytotec-bahrain', 'البحرين'],
  ['/cytotec-oman', 'عُمان']
]) {
  const countryHtml = renderRoute(countryPath);
  checks.push([`صفحة ${countryName} تحتوي H1 وH2 وH3 وH4`, ['<h1', '<h2', '<h3', '<h4'].every((tag) => countryHtml.includes(tag))]);
}

const doctor = renderRoute('/doctor');
checks.push(['صفحة الطبيب تعرض الاسم', doctor.includes('د. هيثم الخطيب')]);
checks.push(['صفحة الطبيب تعرض الاختصاص', doctor.includes('جراحة النساء والتوليد')]);

const notFound = renderRoute('/صفحة-غير-موجودة');
checks.push(['صفحة 404 تعمل', notFound.includes('الصفحة غير موجودة')]);
const invalidArticle = renderRoute('/articles/مقال-غير-موجود-اختبار');
checks.push(['slug غير صحيح يعرض 404 (منع soft-404)', invalidArticle.includes('الصفحة غير موجودة')]);
checks.push([
  'slug غير صحيح لا يسقط إلى مقال آخر (لا fallback لأول مقال)',
  !targetArticle?.title || !invalidArticle.includes(targetArticle.title)
]);
const admin = renderRoute('/admin');
checks.push(['لوحة الإدارة تعرض تسجيل الدخول', admin.includes('لوحة الإدارة والتحكم')]);

for (const [name, ok] of checks) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ✔ ${name}`);
}

await server.close();
console.log(failures === 0 ? '\nنتيجة اختبار العرض: نجاح كامل ✔' : `\nنتيجة اختبار العرض: ${failures} فشل ✖`);
process.exit(failures === 0 ? 0 : 1);
