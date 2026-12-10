#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const KEY = "ea98bf4f853d406fe2ac706aa53202c5";
const KEY_LOCATION = "https://femseha.com/" + KEY + ".txt";
const isProduction = process.env.VERCEL_ENV === "production" || process.env.CF_PAGES_BRANCH === "main";

const sitemapPath = path.join(PUBLIC_DIR, "sitemap.xml");
if (!fs.existsSync(sitemapPath)) {
  console.warn("IndexNow skipped: sitemap.xml was not generated.");
  process.exit(0);
}

let keyResponse;
try {
  keyResponse = await fetch(KEY_LOCATION, {
    headers: { "User-Agent": "IndexNow" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000)
  });
} catch (error) {
  console.warn("IndexNow skipped: public key check failed:", error instanceof Error ? error.message : String(error));
  process.exit(0);
}
if (!keyResponse.ok || (await keyResponse.text()).trim() !== KEY) {
  console.warn("IndexNow skipped: public key file could not be verified (HTTP " + keyResponse.status + ").");
  process.exit(0);
}

if (!isProduction) {
  console.log("IndexNow key verified; sitemap submission skipped for preview/non-production build.");
  process.exit(0);
}

const urls = [...fs.readFileSync(sitemapPath, "utf8").matchAll(/<loc>(.*?)<\/loc>/g)]
  .map((match) => match[1].replaceAll("&amp;", "&"))
  .filter((url) => {
    try { return new URL(url).hostname === "femseha.com"; }
    catch { return false; }
  });

if (!urls.length) {
  console.warn("IndexNow skipped: sitemap contains no canonical FemSeha URLs.");
  process.exit(0);
}

try {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: "femseha.com",
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: [...new Set(urls)].slice(0, 10000)
    }),
    signal: AbortSignal.timeout(8000)
  });
  const responseBody = await response.text();
  if (response.ok) {
    console.log("IndexNow accepted " + new Set(urls).size + " FemSeha URLs (HTTP " + response.status + ").");
  } else {
    console.warn("IndexNow submission returned HTTP " + response.status + ": " + responseBody.slice(0, 500) + "; build continues.");
  }
} catch (error) {
  console.warn("IndexNow submission failed; build continues:", error instanceof Error ? error.message : String(error));
}
