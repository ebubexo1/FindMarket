/**
 * Best-effort web context for terms the market index does not know yet.
 *
 * We use Wikipedia's public API rather than scraping a search engine: it is
 * stable, free, and gives a short plain-text extract we can show next to the
 * empty search state. The call is short-timeout, cached, and never allowed to
 * break a search response.
 */

import type { WebContext } from "../lib/types";
import { cacheGet, cacheSet } from "./cache";
import { config } from "./config";
import { normalizeSearch } from "./lexicon";

type WikiPage = {
  title?: string;
  extract?: string;
  fullurl?: string;
  missing?: unknown;
  pageprops?: { disambiguation?: unknown };
};

type WikiResponse = {
  query?: {
    pages?: Record<string, WikiPage> | WikiPage[];
  };
};

const CACHE_TTL_SECONDS = 60 * 60 * 6;
const EMPTY_CACHE_TTL_SECONDS = 60 * 10;
const MIN_EXTRACT_LENGTH = 60;
const MAX_EXTRACT_LENGTH = 420;

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "list",
  "of",
  "in",
  "on",
  "to",
  "a",
  "an",
]);

/**
 * Wikipedia's search is generous: "fairly used phone" can return a cartoon
 * character page. Only keep a page whose title and extract actually share
 * enough words with what we asked for.
 */
function isRelevant(query: string, title: string, extract: string): boolean {
  if (/^list of\b/i.test(title)) return false;

  const tokens = normalizeSearch(query)
    .split(" ")
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
  if (tokens.length === 0) return false;

  const titleText = ` ${normalizeSearch(title)} `;
  const bodyText = ` ${normalizeSearch(`${title} ${extract}`)} `;
  const titleHits = tokens.filter((token) => titleText.includes(` ${token}`)).length;
  const bodyHits = tokens.filter((token) => bodyText.includes(` ${token}`)).length;

  return titleHits >= 1 && bodyHits >= Math.ceil(tokens.length / 2);
}

function firstPage(body: WikiResponse): WikiPage | null {
  const pages = body.query?.pages;
  if (!pages) return null;
  const list = Array.isArray(pages) ? pages : Object.values(pages);
  return (
    list.find(
      (page) =>
        !page.missing &&
        !page.pageprops?.disambiguation &&
        typeof page.extract === "string" &&
        page.extract.trim().length >= MIN_EXTRACT_LENGTH,
    ) ?? null
  );
}

export async function lookupWebContext(query: string): Promise<WebContext | null> {
  const cleaned = query.trim().slice(0, 120);
  if (!config.searchWebLookup || cleaned.length < 3) return null;

  const cacheKey = `web:${normalizeSearch(cleaned)}`;
  const cached = await cacheGet<{ context: WebContext | null }>(cacheKey);
  if (cached) return cached.context;

  let context: WebContext | null = null;

  try {
    const url = new URL("https://en.wikipedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("generator", "search");
    url.searchParams.set("gsrsearch", cleaned);
    url.searchParams.set("gsrlimit", "1");
    url.searchParams.set("prop", "extracts|info|pageprops");
    url.searchParams.set("inprop", "url");
    url.searchParams.set("exintro", "1");
    url.searchParams.set("explaintext", "1");
    url.searchParams.set("redirects", "1");
    url.searchParams.set("format", "json");

    const response = await fetch(url, {
      headers: {
        // Wikimedia asks clients to identify themselves.
        "user-agent": "FindMarket/1.0 (market index; web context lookup)",
        accept: "application/json",
      },
      signal: AbortSignal.timeout(config.webLookupTimeoutMs),
    });

    if (response.ok) {
      const body = (await response.json()) as WikiResponse;
      const page = firstPage(body);

      if (
        page?.title &&
        page.extract &&
        isRelevant(cleaned, page.title, page.extract)
      ) {
        const extract = page.extract.trim();
        context = {
          title: page.title,
          extract:
            extract.length > MAX_EXTRACT_LENGTH
              ? `${extract.slice(0, MAX_EXTRACT_LENGTH).trimEnd()}…`
              : extract,
          url:
            page.fullurl && page.fullurl.startsWith("https://")
              ? page.fullurl
              : `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title)}`,
          source: "Wikipedia",
        };
      }
    }
  } catch {
    // Offline, blocked or slow: search still works without web context.
    context = null;
  }

  await cacheSet(
    cacheKey,
    { context },
    context ? CACHE_TTL_SECONDS : EMPTY_CACHE_TTL_SECONDS,
  );

  return context;
}
