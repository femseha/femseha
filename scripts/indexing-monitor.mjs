#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPORT_DIR = path.join(ROOT, "reports");
const REPORT_PATH = path.join(REPORT_DIR, "indexing-report.md");
const BASE = "https://femseha.com";
const GSC_SITE = "sc-domain:femseha.com";
const GSC_SITEMAP = BASE + "/sitemap.xml";
const USER_AGENT = "FemSeha-Indexing-Monitor/1.0 (+https://femseha.com)";
const MAX_URLS = 500;
const TIMEOUT_MS = 12000;

const now = new Date();
const findings = { errors: [], warnings: [], checked: [], inconclusive: [] };

function b64url(value) {
  return Buffer.from(value).toString("base64url");
}
function md(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}
async function request(url, options = {}) {
  return fetch(url, {
    ...options,
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": USER_AGENT, ...(options.headers || {}) }
  });
}
function locs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)]
    .map((m) => m[1].replaceAll("&amp;", "&").trim());
}
async function getText(url) {
  const response = await request(url);
  if (!response.ok) throw new Error(url + " returned HTTP " + response.status);
  return { response, text: await response.text() };
}
async function readSitemap() {
  let sitemap = BASE + "/sitemap.xml";
  let xml;
  try {
    const index = await getText(BASE + "/sitemap-index.xml");
    const refs = locs(index.text);
    sitemap = refs.find((u) => /\\/sitemap\\.xml(?:$|\\?)/i.test(u) && !/image-sitemap/i.test(u)) || sitemap;
    const page = await getText(sitemap);
    xml = page.text;
  } catch (error) {
    const localPath = path.join(ROOT, "public", "sitemap.xml");
    if (!fs.existsSync(localPath)) throw error;
    xml = fs.readFileSync(localPath, "utf8");
    findings.warnings.push({
      url: sitemap,
      reason: "Live sitemap could not be fetched by this runner; using the committed sitemap as a fallback. " +
        (error instanceof Error ? error.message : String(error))
    });
  }
  const urls = [...new Set(locs(xml).filter((u) => {
    try {
      const p = new URL(u);
      return p.origin === BASE && !p.pathname.startsWith("/admin") && !p.pathname.startsWith("/search");
    } catch { return false; }
  }))];
  if (!urls.length) throw new Error("Page sitemap contains no canonical FemSeha URLs.");
  return { sitemap, total: urls.length, urls: urls.slice(0, MAX_URLS) };
}
async function auditPage(url) {
  try {
    const response = await request(url, { headers: { Accept: "text/html,application/xhtml+xml" } });
    const html = await response.text();
    const challenge = response.status === 403 || response.status === 503 ||
      /cf-chl-|challenge-platform|Just a moment\.\.\./i.test(html);
    if (challenge) {
      findings.inconclusive.push({ url, reason: "Cloudflare challenge/access restriction; indexing outcome not inferred." });
      return;
    }
    if (!response.ok) {
      findings.errors.push({ url, reason: "HTTP " + response.status });
      return;
    }
    const finalUrl = response.url || url;
    if (finalUrl !== url) findings.warnings.push({ url, reason: "Redirected to " + finalUrl });
    const c = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i) ||
      html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
    if (!c) findings.warnings.push({ url, reason: "Canonical tag not detected in returned HTML." });
    else {
      try {
        const canonical = new URL(c[1], finalUrl).href.replace(/\/$/, "");
        if (canonical !== url.replace(/\/$/, "")) findings.warnings.push({ url, reason: "Canonical points to " + canonical });
      } catch { findings.warnings.push({ url, reason: "Invalid canonical URL: " + c[1] }); }
    }
    if (/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html) ||
        /<meta\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html)) {
      findings.errors.push({ url, reason: "Page contains meta robots noindex." });
    }
    findings.checked.push(url);
  } catch (error) {
    findings.errors.push({ url, reason: error instanceof Error ? error.message : String(error) });
  }
}
async function googleToken() {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  let account;
  try { account = JSON.parse(raw); }
  catch { throw new Error("GSC_SERVICE_ACCOUNT_JSON is not valid JSON."); }
  if (!account.client_email || !account.private_key) throw new Error("Service account JSON lacks client_email/private_key.");
  const issued = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/webmasters",
    aud: account.token_uri || "https://oauth2.googleapis.com/token",
    iat: issued,
    exp: issued + 3600
  }));
  const unsigned = header + "." + payload;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + "." + signer.sign(account.private_key, "base64url");
  const response = await fetch(account.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Google OAuth failed: " + JSON.stringify(data).slice(0, 500));
  return data.access_token;
}
async function submitGoogleSitemap() {
  const token = await googleToken();
  if (!token) return "SKIPPED: GSC_SERVICE_ACCOUNT_JSON secret is not configured.";
  const endpoint = "https://www.googleapis.com/webmasters/v3/sites/" +
    encodeURIComponent(GSC_SITE) + "/sitemaps/" + encodeURIComponent(GSC_SITEMAP);
  const response = await fetch(endpoint, {
    method: "PUT",
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const body = await response.text();
  if (!response.ok) throw new Error("Google sitemap submission HTTP " + response.status + ": " + body.slice(0, 500));
  return "Submitted to Google Search Console (HTTP " + response.status + "). This is a crawl hint, not an indexing guarantee.";
}
async function main() {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const sitemap = await readSitemap();
  let cursor = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (cursor < sitemap.urls.length) await auditPage(sitemap.urls[cursor++]);
  }));
  let google;
  try { google = await submitGoogleSitemap(); }
  catch (error) {
    google = "FAILED: " + (error instanceof Error ? error.message : String(error));
    findings.errors.push({ url: GSC_SITEMAP, reason: google });
  }
  const section = (title, items) => [
    "## " + title,
    ...(items.length ? items.map((x) => "- " + md(x.url) + " — " + md(x.reason)) : ["- None detected."]),
    ""
  ];
  const lines = [
    "# FemSeha indexing monitor report",
    "",
    "- Run time: " + now.toISOString(),
    "- Page sitemap: " + sitemap.sitemap,
    "- URLs in sitemap: " + sitemap.total,
    "- URLs checked: " + findings.checked.length,
    "- Inconclusive (Cloudflare challenge/access): " + findings.inconclusive.length,
    "- Errors: " + findings.errors.length,
    "- Warnings: " + findings.warnings.length,
    "- Google Search Console: " + google,
    "",
    "> Technical checks and sitemap submission do not prove that Google or Bing indexed a URL.",
    "",
    ...section("Errors", findings.errors),
    ...section("Warnings", findings.warnings),
    ...section("Inconclusive checks", findings.inconclusive),
    "## Checked URLs",
    ...findings.checked.map((u) => "- " + u),
    ""
  ];
  fs.writeFileSync(REPORT_PATH, lines.join("\n"), "utf8");
  const summary = [
    "### FemSeha indexing monitor",
    "- Sitemap URLs: " + sitemap.total,
    "- Checked: " + findings.checked.length,
    "- Errors: " + findings.errors.length,
    "- Warnings: " + findings.warnings.length,
    "- Inconclusive: " + findings.inconclusive.length,
    "- Google: " + google,
    "- Full report is available in the workflow artifact."
  ].join("\n");
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
  console.log(summary);
  if (findings.errors.length) process.exitCode = 1;
}
main().catch((error) => {
  console.error("Indexing monitor failed:", error);
  process.exitCode = 1;
});
