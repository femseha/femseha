import { useEffect } from "react";
import { SITE, DOCTOR } from "../data/site";
import { normalizeArticleImageUrl, preferredWebpImageUrl } from "./article-media";

export interface SeoProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  canonicalUrl?: string;
  jsonLd?: object | object[];
  keywords?: string;
  image?: string;
  type?: string;
  robots?: string;
  noCanonical?: boolean;
}

const cleanBrand = (value?: string) => value || "";

const ARTICLE_SEO_TITLES: Record<string, string> = {
  "adwiyat-ijhad-alhaml-fi-al-saudia": "أدوية الإجهاض في السعودية | معلومات طبية | سايتوتك",
  "anemia-in-pregnancy-guide": "فقر الدم للحامل | الأسباب ومخزون الحديد | سايتوتك",
  "cytotec-gulf-kuwait-bahrain-uae-protocols": "ميزوبروستول في الخليج | معلومات تنظيمية | سايتوتك",
  "delayed-period-causes-besides-pregnancy": "تأخر الدورة بدون حمل | الأسباب الطبية | سايتوتك",
  "early-pregnancy-symptoms-guide": "أعراض الحمل المبكرة | دليل طبي | سايتوتك",
  "gestational-diabetes-guide": "سكري الحمل | الفحص والمتابعة | سايتوتك",
  "home-pregnancy-test-accuracy": "اختبار الحمل المنزلي | التوقيت والدقة | سايتوتك",
  "ijhad-dawai-fi-al-saudia": "الإجهاض الدوائي في السعودية | معلومات طبية | سايتوتك",
  "miscarriage-types-and-symptoms": "الإجهاض التلقائي | الأنواع والأعراض | سايتوتك",
  "morning-sickness-vs-hyperemesis": "غثيان الحمل أم القيء المفرط؟ | الفرق | سايتوتك",
  "nuchal-cord-pregnancy-safety-guide": "التفاف الحبل السري حول الجنين | دليل طبي | سايتوتك",
  "pcos-symptoms-fertility-treatment": "تكيس المبايض وتأخر الحمل | التشخيص | سايتوتك",
  "post-miscarriage-care-recovery": "العناية بعد الإجهاض | التعافي والحمل | سايتوتك",
  "reduced-fetal-movement": "حركة الجنين | الطبيعي وعلامات الخطر | سايتوتك",
  "rh-factor-anti-d-injection": "فصيلة الدم السالبة والحمل | حقنة Anti-D | سايتوتك",
  "subchorionic-hematoma-pregnancy-guide": "التجمع الدموي حول كيس الحمل | هل هو خطير؟ | سايتوتك"
};

export function articleSeoTitle(article?: { slug?: string; title?: string }) {
  if (!article?.slug) return "";
  return ARTICLE_SEO_TITLES[article.slug] || "";
}

function canonicalUrlForPath(path: string) {
  const segments = path.split("/").filter(Boolean);
  return `${SITE.url}${segments.length ? `/${segments.join("/")}/` : "/"}`;
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(url: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", url);
}

export function useSeo(props: SeoProps = {}) {
  const { title, description, canonicalPath, canonicalUrl, jsonLd, keywords, image, type, robots, noCanonical } = props;

  useEffect(() => {
    const url = canonicalUrl || (canonicalPath ? canonicalUrlForPath(canonicalPath) : `${SITE.url}/`);
    const safeTitle = cleanBrand(title || SITE.title);
    const safeDescription = cleanBrand(description || SITE.description);
    const ogImage = image || `${SITE.url}/banner.webp`;

    document.title = safeTitle;
    upsertMeta("name", "description", safeDescription);

    if (keywords) upsertMeta("name", "keywords", keywords);
    else document.querySelector('meta[name="keywords"]')?.remove();

    const robotsValue = robots || "index, follow, max-image-preview:large";
    upsertMeta("name", "robots", robotsValue);

    if (noCanonical) document.querySelector('link[rel="canonical"]')?.remove();
    else upsertCanonical(url);

    upsertMeta("property", "og:title", safeTitle);
    upsertMeta("property", "og:description", safeDescription);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:type", type || "website");
    upsertMeta("property", "og:site_name", SITE.name);
    upsertMeta("property", "og:locale", "ar_SA");
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", safeTitle);
    upsertMeta("name", "twitter:description", safeDescription);
    upsertMeta("name", "twitter:image", ogImage);

    document.querySelectorAll('script[data-seo="page"]').forEach((n) => n.remove());
    if (jsonLd) {
      const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      for (const obj of items) {
        const script = document.createElement("script");
        script.setAttribute("type", "application/ld+json");
        script.setAttribute("data-seo", "page");
        script.textContent = JSON.stringify(obj);
        document.head.appendChild(script);
      }
    }
  }, [title, description, canonicalPath, canonicalUrl, JSON.stringify(jsonLd), keywords, image, type, robots, noCanonical]);
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: `${SITE.url}/`,
    description: SITE.description,
    inLanguage: "ar"
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: SITE.name,
    url: `${SITE.url}/`,
    description: SITE.description,
    telephone: SITE.phone,
    inLanguage: "ar"
  };
}

export function doctorJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Physician",
    name: DOCTOR.name,
    medicalSpecialty: "Obstetrics and Gynecology",
    url: `${SITE.url}/doctor/`,
    telephone: DOCTOR.phone
  };
}

export function breadcrumbJsonLd(crumbs: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: canonicalUrlForPath(c.href)
    }))
  };
}

/**
 * Schema دلالي للمقالات الطبية:
 * MedicalWebPage + about/DefinedTerm + mainEntityOfPage + isPartOf.
 * لا نضيف claims أو أرقاماً غير موجودة في بيانات المقال.
 */
export function articleSeoImage(article?: { image?: string; slug?: string }) {
  if (!article?.image && !article?.slug) return null;
  try {
    const normalized = article.image ? normalizeArticleImageUrl(article.image) : null;
    if (!normalized) return null;
    const filename = normalized.split("?")[0].split("/").pop() || "";
    if (/^banner\./i.test(filename) || /^dr-haitham-hero(?:-|\.)/i.test(filename)) return null;
    return preferredWebpImageUrl(normalized);
  } catch {
    return null;
  }
}

export function articleJsonLd(article?: {
  title?: string;
  summary?: string;
  publishDate?: string;
  modifiedDate?: string;
  slug?: string;
  readTime?: number;
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  image?: string;
}) {
  if (!article) return {};

  const articleUrl = canonicalUrlForPath(`/articles/${article.slug || ""}`);
  const keyword = cleanBrand(article.primaryKeyword);
  const image = articleSeoImage(article);
  const keywords = [article.primaryKeyword, ...(article.secondaryKeywords || [])].filter(Boolean).join(", ");

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${articleUrl}#medical-webpage`,
    headline: cleanBrand(article.title),
    description: cleanBrand(article.summary),
    datePublished: article.publishDate || "",
    ...(article.modifiedDate ? { dateModified: article.modifiedDate } : {}),
    inLanguage: "ar",
    url: articleUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
      ...(image ? { primaryImageOfPage: image } : {})
    },
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
    ...(keyword
      ? {
          about: {
            "@type": "DefinedTerm",
            name: keyword,
            inDefinedTermSet: `${SITE.url}/articles`
          },
          keywords: keywords || keyword
        }
      : keywords ? { keywords } : {}),
    ...(image ? { image } : {}),
    medicalAudience: { "@type": "MedicalAudience", audienceType: "Patient" },
    timeRequired: article.readTime ? `PT${article.readTime}M` : undefined,
    author: {
      "@type": "Physician",
      name: DOCTOR.name,
      medicalSpecialty: "Obstetrics and Gynecology"
    },
    reviewedBy: { "@type": "Physician", name: DOCTOR.name },
    publisher: { "@type": "MedicalOrganization", name: SITE.name, url: SITE.url }
  };
}

export default useSeo;
