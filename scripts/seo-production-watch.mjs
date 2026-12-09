#!/usr/bin/env node

const SITE = "https://femseha.com";
const CRITICAL_PATHS = [
  "/",
  "/articles",
  "/doctor",
  "/consultation",
  "/medical-disclaimer",
  "/cytotec-saudi-arabia",
  "/misoprostol",
  "/products",
  "/order",
  "/delivery",
  "/pharmacies",
  "/articles/abortion-regulations-bahrain-medical-guide",
  "/articles/abortion-medicines-kuwait-medical-guide",
  "/articles/abortion-regulations-uae-medical-guide",
  "/articles/abortion-regulations-qatar-medical-guide",
  // URLs flagged by Search Console for redirect errors; monitor without changing their slugs.
  "/articles/thyroid-and-menstrual-cycle",
  "/articles/morning-sickness-vs-hyperemesis",
];

const timeoutMs = 20_000;
let errors = 0;
const error = (message) => {
  errors += 1;
  console.error(`✖ ${message}`);
};
const ok = (message) => console.log(`✔ ${message}`);

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "FemSeha-SEO-Guardian/1.0" },
    });
    const body = await response.text();
    return { response, body };
  } finally {
    clearTimeout(timer);
  }
}

function canonicalFrom(html) {
  const match = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>/i)
    || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["'][^>]*>/i);
  return match?.[1] || null;
}

function titleFrom(html) {
  return html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || null;
}

function hasNoindex(html) {
  return /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)
    || /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]+name=["']robots["']/i.test(html);
}

console.log("FemSeha SEO Guardian — production check");
console.log(`Site: ${SITE}`);

// Confirm the www hostname resolves and redirects to the preferred canonical host.
try {
  const { response } = await fetchText("https://www.femseha.com/");
  if (response.url !== `${SITE}/`) error(`www host did not finish at ${SITE}/ (final URL: ${response.url})`);
  else ok("www host redirects to the preferred canonical host");
} catch (err) {
  error(`www host request failed: ${err.message}`);
}

let sitemap;
try {
  sitemap = await fetchText(`${SITE}/sitemap.xml`);
  if (!sitemap.response.ok) error(`sitemap.xml returned HTTP ${sitemap.response.status}`);
  else if (!sitemap.body.includes("<urlset")) error("sitemap.xml is not a valid urlset");
  else ok("sitemap.xml is reachable");
} catch (err) {
  error(`sitemap.xml request failed: ${err.message}`);
}

if (sitemap?.body) {
  for (const path of CRITICAL_PATHS) {
    const canonicalPath = path === "/" ? "/" : `/${path.split("/").filter(Boolean).join("/")}/`;
    if (!sitemap.body.includes(`<loc>${SITE}${canonicalPath}</loc>`)) {
      error(`critical URL missing from sitemap: ${path}`);
    }
  }
}

for (const path of CRITICAL_PATHS) {
  const canonicalPath = path === "/" ? "/" : `/${path.split("/").filter(Boolean).join("/")}/`;
  const url = `${SITE}${canonicalPath}`;
  try {
    const { response, body } = await fetchText(url);
    if (!response.ok) {
      error(`${path}: HTTP ${response.status}`);
      continue;
    }
    if (response.url !== url) error(`${path}: unexpected redirect to ${response.url}`);
    const expectedCanonical = `${SITE}${canonicalPath}`;
    const canonical = canonicalFrom(body);
    if (canonical !== expectedCanonical) error(`${path}: canonical is ${canonical || "missing"}`);
    if (hasNoindex(body)) error(`${path}: production HTML contains noindex`);
    if (!titleFrom(body)) error(`${path}: title is missing`);
    else ok(`${path}: HTTP ${response.status}, canonical/title/indexable HTML OK`);
  } catch (err) {
    error(`${path}: request failed: ${err.message}`);
  }
}

console.log(`SEO Guardian result: errors=${errors}`);
if (errors) process.exit(1);
console.log("SEO Guardian PASSED");
