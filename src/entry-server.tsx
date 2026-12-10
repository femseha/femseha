import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';
import { SITE, DOCTOR } from './data/site';
import { CLUSTER_PAGES } from './data/cluster-pages';
import { getArticleBySlug } from './data/articles';
import { articleJsonLd, articleSeoImage, breadcrumbJsonLd, doctorJsonLd, organizationJsonLd, websiteJsonLd } from './lib/seo';

export type RenderResult = {
  html: string;
  title: string;
  description: string;
  canonical: string;
  type: string;
  image?: string;
  jsonLd: object[];
};

const cleanBrand = (value: string) => value;

export function render(url: string): RenderResult {
  const normalizedUrl = url === '/' ? '/' : url.replace(/\/+$/, '');
  const articleMatch = normalizedUrl.match(/^\/articles\/([^/]+)$/);
  const article = articleMatch ? getArticleBySlug(articleMatch[1]) : undefined;
  // Mirror ClusterPage's fallback for legacy routes during server prerendering.
  const clusterRoutes = [
    '/cytotec-saudi-arabia', '/abortion-pills-saudi-arabia', '/misoprostol',
    '/products', '/order', '/delivery', '/pharmacies', '/cytotec-uae',
    '/cytotec-kuwait', '/cytotec-bahrain', '/cytotec-riyadh', '/cytotec-jeddah',
    '/cytotec-makkah', '/cytotec-madinah', '/cytotec-dammam', '/cytotec-khobar',
    '/cytotec-taif', '/cytotec-tabuk', '/cytotec-abha', '/cytotec-jazan',
    '/cytotec-buraydah', '/cytotec-ahsa', '/cytotec-khamis-mushait',
    '/cytotec-qatif', '/cytotec-hail', '/cytotec-najran', '/cytotec-al-baha',
    '/cytotec-sakaka', '/cytotec-arar', '/privacy', '/terms', '/sales-policy',
    '/delivery-policy'
  ];
  const clusterPage = CLUSTER_PAGES[normalizedUrl] || (clusterRoutes.includes(normalizedUrl) ? CLUSTER_PAGES['/cytotec-saudi-arabia'] : undefined);

  let title = 'سايتوتيك - السعودية';
  let description = 'دليل سايتوتيك لصحة المرأة في السعودية: معلومات موثوقة عن سايتوتك وميزوبروستول، مخاطر الاستخدام، علامات الخطر، ومتى تطلبين التقييم الطبي.';
  const routeSegments = normalizedUrl.split('/').filter(Boolean);
  const canonicalPath = routeSegments.length ? `/${routeSegments.join('/')}/` : '/';
  let canonical = `${SITE.url}${canonicalPath}`;
  let type = 'website';
  let image: string | undefined;
  let jsonLd: object[] = [websiteJsonLd()];

  if (article) {
    title = `${article.title} | سايتوتيك - السعودية`;
    description = article.summary.slice(0, 160);
    type = 'article';
    image = articleSeoImage(article) || undefined;
    jsonLd = [
      websiteJsonLd(),
      articleJsonLd(article),
      breadcrumbJsonLd([
        { name: 'الرئيسية', href: '/' },
        { name: 'الأدلة الطبية', href: '/articles' },
        { name: article.title, href: `/articles/${article.slug}` }
      ])
    ];
    if (article.faq?.length) {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: article.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      });
    }
  } else if (clusterPage) {
    title = clusterPage.title;
    canonical = `${SITE.url}${clusterPage.path.endsWith('/') ? clusterPage.path : clusterPage.path + '/'}`;
    description = clusterPage.description;
    image = clusterPage.image ? new URL(clusterPage.image, SITE.url).href : undefined;
    jsonLd = [
      websiteJsonLd(),
      breadcrumbJsonLd([
        { name: 'الرئيسية', href: '/' },
        ...(clusterPage.breadcrumb || []).map((name) => ({ name, href: clusterPage.path }))
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: clusterPage.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ];
  } else if (normalizedUrl === '/طريقة-حساب-عمر-الحمل') {
    title = 'طريقة حساب عمر الحمل | حاسبة الحمل الدقيقة | د. هيثم الخطيب';
    description = 'حاسبة الحمل الدقيقة لحساب عمر الحمل وموعد الولادة المتوقع بالأسابيع والأشهر، مع التاريخ الميلادي والهجري وجدول مبسط لمراحل الحمل.';
    image = 'https://femseha.com/saudi-cytotec-logo.webp';
    jsonLd = [
      websiteJsonLd(),
      doctorJsonLd(),
      breadcrumbJsonLd([
        { name: 'الرئيسية', href: '/' },
        { name: 'حاسبة الحمل الدقيقة', href: '/طريقة-حساب-عمر-الحمل' }
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'حاسبة الحمل الدقيقة',
        applicationCategory: 'HealthApplication',
        operatingSystem: 'Web',
        url: 'https://femseha.com/طريقة-حساب-عمر-الحمل',
        description: 'أداة تثقيفية لحساب عمر الحمل وموعد الولادة المتوقع بالتاريخ الميلادي والهجري.'
      }
    ];
  } else if (normalizedUrl === '/articles') {
    title = 'الأدلة الطبية وصحة المرأة | سايتوتيك - السعودية';
    description = 'مكتبة سايتوتيك - السعودية للأدلة التثقيفية في صحة المرأة والحمل والخصوبة والدورة والصحة الإنجابية.';
  } else if (normalizedUrl === '/doctor') {
    title = `عن الطبيب | ${DOCTOR.name} | سايتوتيك - السعودية`;
    description = `${DOCTOR.name} — ${DOCTOR.title}. ${DOCTOR.experience}. استشارات طبية تخصصية في صحة المرأة والتوليد والعقم.`;
    jsonLd = [websiteJsonLd(), organizationJsonLd(), doctorJsonLd(), breadcrumbJsonLd([
      { name: 'الرئيسية', href: '/' },
      { name: 'عن الطبيب', href: '/doctor' }
    ])];
  } else if (normalizedUrl === '/consultation') {
    title = `الاستشارة الطبية | ${DOCTOR.name} | سايتوتيك - السعودية`;
    description = `احجزي استشارتك الطبية مع ${DOCTOR.name} في صحة المرأة والتوليد والعقم.`;
    jsonLd = [websiteJsonLd(), doctorJsonLd(), breadcrumbJsonLd([
      { name: 'الرئيسية', href: '/' },
      { name: 'الاستشارة الطبية', href: '/consultation' }
    ])];
  } else if (normalizedUrl === '/medical-disclaimer') {
    title = 'إخلاء المسؤولية الطبية | سايتوتيك - السعودية';
    description = 'إخلاء المسؤولية الطبية لموقع سايتوتيك - السعودية: المحتوى تثقيفي عام بإشراف طبي ولا يغني عن التقييم الطبي المباشر.';
    jsonLd = [websiteJsonLd(), breadcrumbJsonLd([
      { name: 'الرئيسية', href: '/' },
      { name: 'إخلاء المسؤولية الطبية', href: '/medical-disclaimer' }
    ])];
  }

  const html = renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>
  );

  return { html, title: cleanBrand(title), description: cleanBrand(description), canonical, type, image, jsonLd };
}
