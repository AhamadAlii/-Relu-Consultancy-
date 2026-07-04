import type {
  SerperInsights,
  SerperOrganicResult,
  SerperSearchResponse,
} from "@/types";
import { getDomain, withRetry } from "@/lib/utils";

const SERPER_ENDPOINT = "https://google.serper.dev/search";

function getApiKey(): string {
  const key = process.env.SERPER_API_KEY;
  if (!key) throw new Error("SERPER_API_KEY is not configured.");
  return key;
}

/** Low-level Serper search call. */
export async function serperSearch(
  query: string,
  { num = 10, gl = "us", hl = "en" }: { num?: number; gl?: string; hl?: string } = {},
): Promise<SerperSearchResponse> {
  return withRetry(async () => {
    const res = await fetch(SERPER_ENDPOINT, {
      method: "POST",
      headers: {
        "X-API-KEY": getApiKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num, gl, hl }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Serper request failed (${res.status}): ${body.slice(0, 200)}`);
    }
    return (await res.json()) as SerperSearchResponse;
  });
}

const IGNORE_DOMAINS = [
  "wikipedia.org",
  "linkedin.com",
  "crunchbase.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "youtube.com",
  "bloomberg.com",
  "reuters.com",
  "forbes.com",
  "google.com",
  "amazon.com/",
  "glassdoor.com",
  "indeed.com",
  "yelp.com",
  "pitchbook.com",
];

/**
 * Find the official website for a company name using Serper.
 * Prefers the knowledgeGraph website, then the first non-directory organic result.
 */
export async function findOfficialWebsite(companyName: string): Promise<string | null> {
  const res = await serperSearch(`${companyName} official website`, { num: 10 });

  if (res.knowledgeGraph?.website) {
    return res.knowledgeGraph.website;
  }

  const candidate = res.organic?.find((r) => {
    const link = r.link.toLowerCase();
    return !IGNORE_DOMAINS.some((d) => link.includes(d));
  });

  return candidate?.link ?? res.organic?.[0]?.link ?? null;
}

function firstLinkMatching(
  results: SerperOrganicResult[] | undefined,
  needle: string,
): string | null {
  return results?.find((r) => r.link.toLowerCase().includes(needle))?.link ?? null;
}

/**
 * Gather a comprehensive set of public insights about a company via Serper.
 * Runs several searches in parallel.
 */
export async function gatherCompanyInsights(
  companyName: string,
  website: string | null,
): Promise<SerperInsights> {
  const domain = website ? getDomain(website) : companyName;

  const [profileRes, competitorRes, newsRes, contactRes] = await Promise.all([
    serperSearch(`${companyName} company profile products funding industry`, { num: 10 }),
    serperSearch(`${companyName} competitors alternatives`, { num: 10 }),
    serperSearch(`${companyName} news`, { num: 6 }),
    serperSearch(`${companyName} headquarters address phone contact`, { num: 6 }),
  ]);

  const kg =
    profileRes.knowledgeGraph ??
    contactRes.knowledgeGraph ??
    competitorRes.knowledgeGraph ??
    null;

  const allOrganic = [
    ...(profileRes.organic ?? []),
    ...(contactRes.organic ?? []),
  ];

  return {
    website,
    knowledgeGraph: kg,
    profile: profileRes.organic ?? [],
    news: newsRes.organic ?? [],
    competitors: competitorRes.organic ?? [],
    linkedin: firstLinkMatching(allOrganic, "linkedin.com"),
    crunchbase: firstLinkMatching(allOrganic, "crunchbase.com"),
    wikipedia: firstLinkMatching(allOrganic, "wikipedia.org"),
    phone: kg?.phoneNumber ?? null,
    address: kg?.address ?? null,
  };
}
