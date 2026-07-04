// ============================================================================
// Core shared types for the Company Research Assistant
// ============================================================================

export interface Competitor {
  name: string;
  website: string;
  reason: string;
}

/** The structured analysis returned by the AI model. */
export interface CompanyReport {
  companyName: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  industry: string;
  summary: string;
  products: string[];
  services: string[];
  painPoints: string[];
  strengths: string[];
  weaknesses: string[];
  businessModel: string;
  targetCustomers: string[];
  marketPosition?: string;
  competitiveAdvantages?: string[];
  technologyStack?: string[];
  customerSegments?: string[];
  opportunities?: string[];
  competitors: Competitor[];
}

// ---------------------------------------------------------------------------
// Crawler
// ---------------------------------------------------------------------------

export interface CrawledPage {
  url: string;
  title: string;
  headings: string[];
  paragraphs: string[];
  lists: string[];
  wordCount: number;
}

export interface CrawlResult {
  baseUrl: string;
  favicon: string | null;
  logo: string | null;
  pages: CrawledPage[];
  emails: string[];
  phones: string[];
  addresses: string[];
  metadata: {
    title?: string;
    description?: string;
    ogImage?: string;
    ogSiteName?: string;
  };
  stats: {
    pagesVisited: number;
    pagesCrawled: number;
    wordCount: number;
    durationMs: number;
  };
}

// ---------------------------------------------------------------------------
// Serper
// ---------------------------------------------------------------------------

export interface SerperOrganicResult {
  title: string;
  link: string;
  snippet?: string;
  position?: number;
}

export interface SerperKnowledgeGraph {
  title?: string;
  type?: string;
  website?: string;
  description?: string;
  phoneNumber?: string;
  address?: string;
  attributes?: Record<string, string>;
  imageUrl?: string;
}

export interface SerperSearchResponse {
  knowledgeGraph?: SerperKnowledgeGraph;
  organic?: SerperOrganicResult[];
  peopleAlsoAsk?: { question: string; snippet?: string }[];
  relatedSearches?: { query: string }[];
}

/** Aggregated Serper insight blob passed to the AI. */
export interface SerperInsights {
  website: string | null;
  knowledgeGraph: SerperKnowledgeGraph | null;
  profile: SerperOrganicResult[];
  news: SerperOrganicResult[];
  competitors: SerperOrganicResult[];
  linkedin: string | null;
  crunchbase: string | null;
  wikipedia: string | null;
  phone: string | null;
  address: string | null;
}

// ---------------------------------------------------------------------------
// OpenRouter
// ---------------------------------------------------------------------------

export interface OpenRouterModel {
  id: string;
  name: string;
  context_length?: number;
  description?: string;
  pricing?: {
    prompt?: string;
    completion?: string;
  };
}

export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

// ---------------------------------------------------------------------------
// Research flow
// ---------------------------------------------------------------------------

export type ResearchStageId =
  | "searching"
  | "finding-website"
  | "crawling"
  | "extracting"
  | "researching"
  | "ai-analysis"
  | "finding-competitors"
  | "generating-pdf"
  | "completed";

export type StageStatus = "pending" | "active" | "done" | "error";

export interface ResearchStage {
  id: ResearchStageId;
  label: string;
  status: StageStatus;
  detail?: string;
}

/** Server-sent event payloads streamed from /api/research. */
export type ResearchEvent =
  | { type: "stage"; id: ResearchStageId; status: StageStatus; detail?: string }
  | { type: "meta"; crawl: CrawlResult; serper: SerperInsights }
  | { type: "token"; text: string }
  | { type: "usage"; usage: TokenUsage }
  | { type: "report"; report: CompanyReport }
  | { type: "error"; message: string }
  | { type: "done" };

export interface ResearchArtifacts {
  report: CompanyReport;
  crawl: CrawlResult | null;
  serper: SerperInsights | null;
  usage: TokenUsage | null;
  model: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  artifacts?: ResearchArtifacts;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
}

export interface AppSettings {
  applicantName: string;
  applicantEmail: string;
  discordBotToken: string;
  discordChannelId: string;
  selectedModel: string;
}
