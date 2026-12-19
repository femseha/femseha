#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "public", "image-sitemap.xml");
const SITE = "https://femseha.com";
const DATA_FILES = [
  "src/data/articles.json",
  "src/data/seo-supporting-articles.json",
  ...Array.from({ length: 11 }, (_, i) => `src/data/seo-content-batch-${String(i + 1).padStart(2, "0")}.json`)
];

const escapeXml = (value) => String(value)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&apos;");

const seen = new Set();
const entries = [];
for (const relativePath of DATA_FILES) {
  const filePath = path.join(ROOT, relativePath);
  if (!fs.existsSync(filePath)) continue;
  const articles = JSON.parse(fs.readFileSync(filePath, "utf8"));
  for (const article of articles) {
    if (!article?.slug || seen.has(article.slug) || !article.image) continue;
    let image;
    try {
      image = new URL(article.image, SITE);
    } catch {
      continue;
    }
    if (image.origin !== SITE || !/^\/images\//.test(image.pathname)) continue;
    if (/^\/(?:banner|dr-haitham-hero)\./i.test(image.pathname)) continue;
    image.hash = "";
    const diskPath = path.join(ROOT, "public", image.pathname.replace(/^\//, ""));
    if (!fs.existsSync(diskPath)) continue;
    seen.add(article.slug);
    const pagePath = `/articles/${article.slug}/`;
    entries.push(`  <url>
    <loc>${SITE}${pagePath}</loc>
    <image:image><image:loc>${escapeXml(image.href)}</image:loc></image:image>
  </url>`);
  }
}

fs.writeFileSync(OUTPUT, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join("\n")}
</urlset>
`, "utf8");

console.log(`Image sitemap generated: ${entries.length} verified page/image pairs.`);
