#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "public", "image-sitemap.xml");
const DATA_DIR = path.join(ROOT, "src", "data");
const PUBLIC_DIR = path.join(ROOT, "public");
const SITE = "https://femseha.com";

const sources = [
  "articles.json",
  "seo-supporting-articles.json",
  ...Array.from({ length: 11 }, (_, i) => "seo-content-batch-" + String(i + 1).padStart(2, "0") + ".json")
];

const escapeXml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&apos;");

const isGenericImage = (value) => {
  const filename = String(value || "").split("?")[0].split("/").pop() || "";
  return /^banner\./i.test(filename) || /^dr-haitham-hero(?:-|\.)/i.test(filename);
};

const isPromotionalContactGraphic = (value) => {
  const pathname = String(value || "").split("?")[0];
  return /(?:ijhad-dawai-fi-al-saudia|adwiyat-ijhad-alhaml-fi-al-saudia|image-mtm[\w-]*)/i.test(pathname);
};

const overrideSource = fs.readFileSync(path.join(DATA_DIR, "image-seo-overrides.ts"), "utf8");
const overrides = new Map();
for (const match of overrideSource.matchAll(/"([^"]+)"\s*:\s*\{\s*image:\s*"([^"]+)"\s*,\s*imageAlt:\s*"([^"]+)"/g)) {
  overrides.set(match[1], { image: match[2], alt: match[3] });
}

const allArticles = [];
for (const file of sources) {
  const filePath = path.join(DATA_DIR, file);
  if (!fs.existsSync(filePath)) continue;
  const records = JSON.parse(fs.readFileSync(filePath, "utf8"));
  for (const article of records) {
    if (!article?.slug || !article?.title || allArticles.some((item) => item.slug === article.slug)) continue;
    allArticles.push(article);
  }
}

const excluded = (article) => {
  const title = String(article.title || "");
  return article.slug === "cytotec-misoprostol-saudi-riyadh-guide"
    || article.slug === "cytotec-in-saudi-arabia-medical-info-risks"
    || article.primaryKeyword === "حبوب سايتوتك في السعودية"
    || /ميزوبرستول في السعودية\s*\|\s*الموقع الرسمي/i.test(title)
    || /سايتوتك في السعودية\s*\|\s*بقلم/i.test(title)
    || /حبوب سايتوتك في السعودية\s*:\s*أسرار/i.test(title)
    || /حبوب سايتوتك الأصلية في السعودية/i.test(title);
};

function publicImage(value) {
  if (!value) return null;
  let parsed;
  try { parsed = new URL(value, SITE); } catch { return null; }
  if (parsed.protocol !== "https:" || parsed.hostname !== "femseha.com") return null;
  if (!/\.(?:avif|gif|jpe?g|png|webp|svg)$/i.test(parsed.pathname)) return null;
  const relative = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
  const diskPath = path.resolve(PUBLIC_DIR, relative);
  if (!diskPath.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(diskPath)) return null;
  return { url: parsed.href };
}

const urlEntries = [];
const homeImages = [
  ["/images/dr-haitham-hero-1408w.webp", "البانر الرئيسي لموقع سايتوتيك - السعودية", "دليل صحة المرأة والمعلومات الطبية بإشراف طبي."],
  ["/images/whatsapp-consultation.webp", "بانر الاستشارة الطبية عبر واتساب", "التواصل للاستفسار الطبي مع د. هيثم الخطيب."],
  ["/banner.webp", "الصورة الرئيسية التعريفية لموقع سايتوتيك - السعودية", "معلومات طبية وتثقيف صحي لصحة المرأة."]
];
const homeValid = homeImages.map(([image, title, caption]) => {
  const valid = publicImage(image);
  return valid ? { image: valid.url, title, caption } : null;
}).filter(Boolean);

if (homeValid.length) {
  urlEntries.push("  <url>\n    <loc>" + SITE + "/</loc>\n"
    + homeValid.map((item) => "    <image:image><image:loc>" + escapeXml(item.image)
      + "</image:loc><image:title>" + escapeXml(item.title)
      + "</image:title><image:caption>" + escapeXml(item.caption)
      + "</image:caption></image:image>").join("\n")
    + "\n  </url>");
}

let articleImageCount = 0;
for (const article of allArticles.filter((item) => !excluded(item))) {
  const override = overrides.get(article.slug);
  const currentImage = article.image && !isGenericImage(article.image) ? article.image : null;
  // Preserve uploaded article images and their established URLs. Curated SEO assets are
  // fallbacks only when the record has no dedicated image or points to the generic banner.
  const selectedImage = currentImage || override?.image;
  if (isGenericImage(selectedImage) || isPromotionalContactGraphic(selectedImage)) continue;
  const valid = publicImage(selectedImage);
  if (!valid) continue;

  const title = article.primaryKeyword ? article.primaryKeyword + " | " + article.title : article.title;
  const caption = article.summary || article.title;
  urlEntries.push("  <url>\n    <loc>" + SITE + "/articles/" + encodeURIComponent(article.slug) + "/</loc>\n"
    + "    <image:image>\n      <image:loc>" + escapeXml(valid.url) + "</image:loc>\n"
    + "      <image:title>" + escapeXml(title) + "</image:title>\n"
    + "      <image:caption>" + escapeXml(caption) + "</image:caption>\n"
    + "    </image:image>\n  </url>");
  articleImageCount++;
}

fs.writeFileSync(OUTPUT, '<?xml version="1.0" encoding="UTF-8"?>\n'
  + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
  + urlEntries.join("\n") + '\n</urlset>\n', "utf8");

console.log("Image sitemap generated: " + articleImageCount + " indexed article images plus " + homeValid.length + " homepage images.");
