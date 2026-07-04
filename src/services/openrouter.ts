import type {
  CompanyReport,
  CrawlResult,
  OpenRouterModel,
  SerperInsights,
  TokenUsage,
} from "@/types";
import { truncate, withRetry } from "@/lib/utils";

const BASE = "https://openrouter.ai/api/v1";

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not configured.");
  return key;
}

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${getApiKey()}`,
    "Content-Type": "application/json",
    "HTTP-Referer":
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    "X-Title": "Company Research Assistant",
  };
}

/** A curated fallback list used if the /models endpoint is unavailable. */
export const FALLBACK_MODELS: OpenRouterModel[] = [
  { id: "openai/gpt-4.1", name: "OpenAI: GPT-4.1" },
  { id: "openai/gpt-4o-mini", name: "OpenAI: GPT-4o mini" },
  { id: "anthropic/claude-sonnet-4", name: "Anthropic: Claude Sonnet 4" },
  { id: "google/gemini-2.5-pro", name: "Google: Gemini 2.5 Pro" },
  { id: "google/gemini-2.5-flash", name: "Google: Gemini 2.5 Flash" },
  { id: "meta-llama/llama-4-maverick", name: "Meta: Llama 4 Maverick" },
  { id: "deepseek/deepseek-chat", name: "DeepSeek: DeepSeek Chat" },
];

export async function listModels(): Promise<OpenRouterModel[]> {
  try {
    const res = await fetch(`${BASE}/models`, { headers: headers() });
    if (!res.ok) return FALLBACK_MODELS;
    const json = (await res.json()) as { data?: OpenRouterModel[] };
    const models = (json.data ?? [])
      .map((m) => ({
        id: m.id,
        name: m.name ?? m.id,
        context_length: m.context_length,
        pricing: m.pricing,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return models.length ? models : FALLBACK_MODELS;
  } catch {
    return FALLBACK_MODELS;
  }
}

// ---------------------------------------------------------------------------
// Prompt construction
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are a world-class business analyst and competitive-intelligence researcher.
You will be given raw crawled website content and public search data about a company.
Analyze everything carefully and produce a rigorous, factual company research report.

Rules:
- Base your analysis on the provided data. Do not invent facts. If something is unknown, use an empty string or empty array.
- Identify competitors based on the same industry, country, similar products/services, and similar market. For each competitor include a real website URL and a concise reason.
- Return ONLY valid JSON. No markdown, no code fences, no commentary before or after.

The JSON MUST match this exact shape:
{
  "companyName": "",
  "website": "",
  "phone": "",
  "email": "",
  "address": "",
  "industry": "",
  "summary": "",
  "products": [],
  "services": [],
  "painPoints": [],
  "strengths": [],
  "weaknesses": [],
  "businessModel": "",
  "targetCustomers": [],
  "marketPosition": "",
  "competitiveAdvantages": [],
  "technologyStack": [],
  "customerSegments": [],
  "opportunities": [],
  "competitors": [{ "name": "", "website": "", "reason": "" }]
}`;

export function buildResearchPayload(
  crawl: CrawlResult,
  serper: SerperInsights,
): string {
  const crawlBlob = crawl.pages
    .map((p) => {
      const parts = [
        `URL: ${p.url}`,
        p.title ? `Title: ${p.title}` : "",
        p.headings.length ? `Headings: ${p.headings.join(" | ")}` : "",
        p.paragraphs.length ? `Content: ${p.paragraphs.join(" ")}` : "",
        p.lists.length ? `Lists: ${p.lists.join("; ")}` : "",
      ].filter(Boolean);
      return parts.join("\n");
    })
    .join("\n\n---\n\n");

  const serperBlob = JSON.stringify(
    {
      website: serper.website,
      knowledgeGraph: serper.knowledgeGraph,
      phone: serper.phone,
      address: serper.address,
      linkedin: serper.linkedin,
      crunchbase: serper.crunchbase,
      wikipedia: serper.wikipedia,
      profileSnippets: serper.profile.map((r) => ({
        title: r.title,
        link: r.link,
        snippet: r.snippet,
      })),
      competitorSnippets: serper.competitors.map((r) => ({
        title: r.title,
        link: r.link,
        snippet: r.snippet,
      })),
      newsSnippets: serper.news.map((r) => ({ title: r.title, snippet: r.snippet })),
    },
    null,
    2,
  );

  return [
    "=== WEBSITE METADATA ===",
    JSON.stringify(crawl.metadata, null, 2),
    `Detected emails: ${crawl.emails.join(", ") || "none"}`,
    `Detected phones: ${crawl.phones.join(", ") || "none"}`,
    "",
    "=== CRAWLED WEBSITE CONTENT ===",
    truncate(crawlBlob, 45000),
    "",
    "=== PUBLIC SEARCH DATA (Serper.dev) ===",
    truncate(serperBlob, 20000),
    "",
    "Now produce the JSON report described in the system prompt.",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Streaming chat completion
// ---------------------------------------------------------------------------

export interface StreamCallbacks {
  onToken?: (text: string) => void;
  onUsage?: (usage: TokenUsage) => void;
}

/**
 * Stream a chat completion from OpenRouter. Returns the full concatenated text.
 */
export async function streamChatCompletion(
  model: string,
  userContent: string,
  callbacks: StreamCallbacks = {},
): Promise<{ text: string; usage: TokenUsage | null }> {
  const res = await withRetry(
    () =>
      fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          model,
          stream: true,
          temperature: 0.4,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userContent },
          ],
        }),
      }),
    { retries: 1, delayMs: 800 },
  );

  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    throw new Error(`OpenRouter request failed (${res.status}): ${body.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  let usage: TokenUsage | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") continue;
      try {
        const parsed = JSON.parse(data);
        const delta: string | undefined = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          callbacks.onToken?.(delta);
        }
        if (parsed.usage) {
          usage = {
            prompt_tokens: parsed.usage.prompt_tokens ?? 0,
            completion_tokens: parsed.usage.completion_tokens ?? 0,
            total_tokens: parsed.usage.total_tokens ?? 0,
          };
          callbacks.onUsage?.(usage);
        }
      } catch {
        /* skip malformed chunk */
      }
    }
  }

  return { text: fullText, usage };
}

/** Extract and parse the JSON report from a raw model response. */
export function parseReport(raw: string): CompanyReport {
  let text = raw.trim();

  // Strip code fences if present.
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();

  // Fall back to first {...} block.
  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1) text = text.slice(start, end + 1);
  }

  const parsed = JSON.parse(text) as Partial<CompanyReport>;

  const arr = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

  return {
    companyName: parsed.companyName ?? "",
    website: parsed.website ?? "",
    phone: parsed.phone ?? "",
    email: parsed.email ?? "",
    address: parsed.address ?? "",
    industry: parsed.industry ?? "",
    summary: parsed.summary ?? "",
    products: arr(parsed.products),
    services: arr(parsed.services),
    painPoints: arr(parsed.painPoints),
    strengths: arr(parsed.strengths),
    weaknesses: arr(parsed.weaknesses),
    businessModel: parsed.businessModel ?? "",
    targetCustomers: arr(parsed.targetCustomers),
    marketPosition: parsed.marketPosition ?? "",
    competitiveAdvantages: arr(parsed.competitiveAdvantages),
    technologyStack: arr(parsed.technologyStack),
    customerSegments: arr(parsed.customerSegments),
    opportunities: arr(parsed.opportunities),
    competitors: Array.isArray(parsed.competitors)
      ? parsed.competitors
          .filter((c): c is NonNullable<typeof c> => !!c && typeof c === "object")
          .map((c) => ({
            name: String(c.name ?? ""),
            website: String(c.website ?? ""),
            reason: String(c.reason ?? ""),
          }))
      : [],
  };
}
