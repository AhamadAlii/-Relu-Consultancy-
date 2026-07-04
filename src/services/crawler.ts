import axios from "axios";
import * as cheerio from "cheerio";
import robotsParser from "robots-parser";
import type { CrawledPage, CrawlResult } from "@/types";
import {
  extractEmails,
  extractPhones,
  getOrigin,
  normalizeUrl,
  unique,
  faviconUrl,
} from "@/lib/utils";

const USER_AGENT =
  "Mozilla/5.0 (compatible; CompanyResearchBot/1.0; +https://example.com/bot)";

// Path fragments we WANT to crawl.
const INCLUDE_PATTERNS = [
  "about",
  "company",
  "product",
  "service",
  "solution",
  "pricing",
  "contact",
  "career",
  "feature",
  "platform",
  "team",
  "who-we-are",
  "what-we-do",
];

// Path fragments we explicitly IGNORE.
const EXCLUDE_PATTERNS = [
  "login",
  "signin",
  "sign-in",
  "signup",
  "sign-up",
  "register",
  "privacy",
  "terms",
  "legal",
  "cookie",
  "blog",
  "news",
  "press",
  "event",
  "webinar",
  "cart",
  "checkout",
  "account",
  "wp-admin",
  "wp-login",
  ".pdf",
  ".jpg",
  ".png",
  ".zip",
  ".xml",
  ".mp4",
];

const MAX_PAGES = 12;
const REQUEST_TIMEOUT = 12000;

interface CrawlOptions {
  maxPages?: number;
  onProgress?: (visited: number, url: string) => void;
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await axios.get<string>(url, {
      timeout: REQUEST_TIMEOUT,
      responseType: "text",
      maxRedirects: 5,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      validateStatus: (s) => s >= 200 && s < 400,
    });
    const contentType = String(res.headers["content-type"] ?? "");
    if (!contentType.includes("html") && contentType !== "") return null;
    return res.data;
  } catch {
    return null;
  }
}

async function loadRobots(origin: string) {
  try {
    const res = await axios.get<string>(`${origin}/robots.txt`, {
      timeout: 6000,
      headers: { "User-Agent": USER_AGENT },
      validateStatus: () => true,
    });
    if (typeof res.data === "string" && res.status < 400) {
      return robotsParser(`${origin}/robots.txt`, res.data);
    }
  } catch {
    /* ignore */
  }
  return null;
}

function shouldCrawl(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  if (EXCLUDE_PATTERNS.some((p) => lower.includes(p))) return false;
  return true;
}

function isRelevant(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  if (lower === "/" || lower === "") return true;
  return INCLUDE_PATTERNS.some((p) => lower.includes(p));
}

function extractPage(url: string, html: string): CrawledPage {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer, header").remove();

  const title = $("title").first().text().trim() || $("h1").first().text().trim();

  const headings: string[] = [];
  $("h1, h2, h3").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t && t.length < 200) headings.push(t);
  });

  const paragraphs: string[] = [];
  $("p").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t && t.length > 30) paragraphs.push(t);
  });

  const lists: string[] = [];
  $("li").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t && t.length > 3 && t.length < 200) lists.push(t);
  });

  const text = [title, ...headings, ...paragraphs, ...lists].join(" ");
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  return {
    url,
    title,
    headings: unique(headings).slice(0, 40),
    paragraphs: unique(paragraphs).slice(0, 60),
    lists: unique(lists).slice(0, 60),
    wordCount,
  };
}

function extractLinks($: cheerio.CheerioAPI, origin: string): string[] {
  const links: string[] = [];
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const abs = new URL(href, origin);
      if (abs.origin !== origin) return; // same-origin only
      abs.hash = "";
      abs.search = ""; // ignore query params / duplicates
      links.push(abs.toString());
    } catch {
      /* ignore */
    }
  });
  return unique(links);
}

function extractMeta(html: string) {
  const $ = cheerio.load(html);
  const logoCandidates = [
    $('meta[property="og:logo"]').attr("content"),
    $('link[rel="apple-touch-icon"]').attr("href"),
    $('img[class*="logo" i]').attr("src"),
    $('img[alt*="logo" i]').attr("src"),
  ].filter(Boolean) as string[];

  return {
    title: $('meta[property="og:title"]').attr("content") || $("title").text().trim(),
    description:
      $('meta[name="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      "",
    ogImage: $('meta[property="og:image"]').attr("content") || "",
    ogSiteName: $('meta[property="og:site_name"]').attr("content") || "",
    logoCandidates,
  };
}

/**
 * Crawl a company website, visiting only relevant pages.
 */
export async function crawlWebsite(
  inputUrl: string,
  options: CrawlOptions = {},
): Promise<CrawlResult> {
  const started = Date.now();
  const maxPages = options.maxPages ?? MAX_PAGES;
  const baseUrl = normalizeUrl(inputUrl);
  const origin = getOrigin(baseUrl);

  if (!origin) throw new Error(`Invalid URL: ${inputUrl}`);

  const robots = await loadRobots(origin);

  const queue: string[] = [baseUrl];
  const seen = new Set<string>([baseUrl]);
  const pages: CrawledPage[] = [];
  let logo: string | null = null;
  const meta: CrawlResult["metadata"] = {};
  let pagesVisited = 0;

  while (queue.length && pages.length < maxPages) {
    const url = queue.shift()!;
    let pathname = "/";
    try {
      pathname = new URL(url).pathname;
    } catch {
      continue;
    }

    if (!shouldCrawl(pathname)) continue;
    if (robots && !robots.isAllowed(url, USER_AGENT)) continue;

    pagesVisited++;
    options.onProgress?.(pagesVisited, url);

    const html = await fetchHtml(url);
    if (!html) continue;

    // Extract meta + logo from the homepage.
    if (pages.length === 0) {
      const m = extractMeta(html);
      meta.title = m.title;
      meta.description = m.description;
      meta.ogImage = m.ogImage;
      meta.ogSiteName = m.ogSiteName;
      if (m.ogImage) logo = m.ogImage;
      else if (m.logoCandidates.length) {
        try {
          logo = new URL(m.logoCandidates[0], origin).toString();
        } catch {
          /* ignore */
        }
      }
    }

    // Only keep content from relevant pages (but still parse homepage for links).
    if (isRelevant(pathname)) {
      pages.push(extractPage(url, html));
    }

    // Enqueue same-origin, relevant links.
    const $ = cheerio.load(html);
    const links = extractLinks($, origin);
    for (const link of links) {
      if (seen.has(link)) continue;
      let p = "/";
      try {
        p = new URL(link).pathname;
      } catch {
        continue;
      }
      if (!shouldCrawl(p)) continue;
      if (!isRelevant(p)) continue;
      seen.add(link);
      queue.push(link);
      if (seen.size > maxPages * 4) break;
    }
  }

  // Aggregate contact info from all crawled text.
  const allText = pages
    .map((p) => [p.title, ...p.headings, ...p.paragraphs, ...p.lists].join(" "))
    .join(" ");
  const emails = extractEmails(allText).slice(0, 10);
  const phones = extractPhones(allText).slice(0, 10);

  const wordCount = pages.reduce((sum, p) => sum + p.wordCount, 0);

  return {
    baseUrl,
    favicon: faviconUrl(baseUrl),
    logo,
    pages,
    emails,
    phones,
    addresses: [],
    metadata: meta,
    stats: {
      pagesVisited,
      pagesCrawled: pages.length,
      wordCount,
      durationMs: Date.now() - started,
    },
  };
}
