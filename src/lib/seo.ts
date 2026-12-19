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

export function canonicalPageUrl(path: string): string {
  const base = new URL(SITE.url);
  const parsed = new URL(path, base);
  if (parsed.origin !== base.origin) throw new Error("Canonical URL must belong to the site origin.");
  const pathname = parsed.pathname === "/" ? "/" : `${parsed.pathname.replace(/\/+$/, "")}/`;
  return `${base.origin}${pathname}`;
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
    const url = canonicalUrl ? canonicalPageUrl(canonicalUrl) : canonicalPageUrl(canonicalPath || "/");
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
    url: SITE.url,
    description: SITE.description,
    inLanguage: "ar"
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: SITE.name,
    url: SITE.url,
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
    url: `${SITE.url}/doctor`,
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
      item: canonicalPageUrl(c.href)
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
    if (/^banner\./i.test(filename) || /^dr-haitham-hero\./i.test(filename)) return null;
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

  const articleUrl = canonicalPageUrl(`/articles/${article.slug || ""}`);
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
