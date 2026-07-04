import { create } from "zustand";
import type {
  ChatMessage,
  Conversation,
  CrawlResult,
  ResearchEvent,
  ResearchStage,
  SerperInsights,
  TokenUsage,
} from "@/types";

const STAGE_TEMPLATE: ResearchStage[] = [
  { id: "searching", label: "Searching…", status: "pending" },
  { id: "finding-website", label: "Finding website…", status: "pending" },
  { id: "crawling", label: "Crawling…", status: "pending" },
  { id: "extracting", label: "Extracting…", status: "pending" },
  { id: "researching", label: "Researching…", status: "pending" },
  { id: "ai-analysis", label: "AI Analysis…", status: "pending" },
  { id: "finding-competitors", label: "Finding competitors…", status: "pending" },
  { id: "generating-pdf", label: "Generating PDF…", status: "pending" },
  { id: "completed", label: "Completed", status: "pending" },
];

function freshStages(): ResearchStage[] {
  return STAGE_TEMPLATE.map((s) => ({ ...s }));
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

interface ResearchState {
  conversations: Conversation[];
  activeId: string | null;
  isRunning: boolean;
  stages: ResearchStage[];
  streamingText: string;
  liveUsage: TokenUsage | null;
  liveCrawl: CrawlResult | null;
  liveSerper: SerperInsights | null;
  error: string | null;
  abortController: AbortController | null;

  // session cache of crawl results by query
  crawlCache: Record<string, { crawl: CrawlResult; serper: SerperInsights }>;

  newConversation: () => void;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  activeConversation: () => Conversation | null;
  runResearch: (query: string, model: string) => Promise<void>;
  reset: () => void;
}

export const useResearchStore = create<ResearchState>((set, get) => ({
  conversations: [],
  activeId: null,
  isRunning: false,
  stages: freshStages(),
  streamingText: "",
  liveUsage: null,
  liveCrawl: null,
  liveSerper: null,
  error: null,
  abortController: null,
  crawlCache: {},

  newConversation: () => {
    const convo: Conversation = {
      id: uid(),
      title: "New research",
      messages: [],
      createdAt: Date.now(),
    };
    set((s) => ({
      conversations: [convo, ...s.conversations],
      activeId: convo.id,
      stages: freshStages(),
      streamingText: "",
      error: null,
      liveUsage: null,
      liveCrawl: null,
      liveSerper: null,
    }));
  },

  selectConversation: (id) => set({ activeId: id, error: null }),

  deleteConversation: (id) =>
    set((s) => {
      const remaining = s.conversations.filter((c) => c.id !== id);
      return {
        conversations: remaining,
        activeId: s.activeId === id ? (remaining[0]?.id ?? null) : s.activeId,
      };
    }),

  activeConversation: () => {
    const { conversations, activeId } = get();
    return conversations.find((c) => c.id === activeId) ?? null;
  },

  reset: () =>
    set({
      stages: freshStages(),
      streamingText: "",
      error: null,
      liveUsage: null,
      liveCrawl: null,
      liveSerper: null,
    }),

  runResearch: async (query, model) => {
    const state = get();
    if (state.isRunning) return;

    // Ensure there is an active conversation.
    let activeId = state.activeId;
    if (!activeId) {
      const convo: Conversation = {
        id: uid(),
        title: query,
        messages: [],
        createdAt: Date.now(),
      };
      activeId = convo.id;
      set((s) => ({
        conversations: [convo, ...s.conversations],
        activeId: convo.id,
      }));
    }

    const userMsg: ChatMessage = {
      id: uid(),
      role: "user",
      content: query,
      createdAt: Date.now(),
    };

    set((s) => ({
      isRunning: true,
      error: null,
      stages: freshStages(),
      streamingText: "",
      liveUsage: null,
      liveCrawl: null,
      liveSerper: null,
      conversations: s.conversations.map((c) =>
        c.id === activeId
          ? {
              ...c,
              title: c.messages.length === 0 ? query : c.title,
              messages: [...c.messages, userMsg],
            }
          : c,
      ),
    }));

    const controller = new AbortController();
    set({ abortController: controller });

    const updateStage = (evt: Extract<ResearchEvent, { type: "stage" }>) => {
      set((s) => ({
        stages: s.stages.map((stage) =>
          stage.id === evt.id
            ? { ...stage, status: evt.status, detail: evt.detail ?? stage.detail }
            : stage,
        ),
      }));
    };

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, model }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Research request failed (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalReport = null;
      let crawl: CrawlResult | null = null;
      let serper: SerperInsights | null = null;
      let usage: TokenUsage | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const chunk of lines) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const json = line.slice(5).trim();
          if (!json) continue;
          let evt: ResearchEvent;
          try {
            evt = JSON.parse(json) as ResearchEvent;
          } catch {
            continue;
          }

          switch (evt.type) {
            case "stage":
              updateStage(evt);
              break;
            case "meta":
              crawl = evt.crawl;
              serper = evt.serper;
              set({ liveCrawl: evt.crawl, liveSerper: evt.serper });
              break;
            case "token":
              set((s) => ({ streamingText: s.streamingText + evt.text }));
              break;
            case "usage":
              usage = evt.usage;
              set({ liveUsage: evt.usage });
              break;
            case "report":
              finalReport = evt.report;
              break;
            case "error":
              throw new Error(evt.message);
            case "done":
              break;
          }
        }
      }

      if (!finalReport) {
        throw new Error("No report was produced.");
      }

      const assistantMsg: ChatMessage = {
        id: uid(),
        role: "assistant",
        content: finalReport.summary || "Research complete.",
        artifacts: {
          report: finalReport,
          crawl,
          serper,
          usage,
          model,
          createdAt: Date.now(),
        },
        createdAt: Date.now(),
      };

      set((s) => ({
        isRunning: false,
        abortController: null,
        conversations: s.conversations.map((c) =>
          c.id === activeId
            ? { ...c, messages: [...c.messages, assistantMsg] }
            : c,
        ),
        crawlCache:
          crawl && serper
            ? { ...s.crawlCache, [query.toLowerCase()]: { crawl, serper } }
            : s.crawlCache,
      }));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.name === "AbortError"
            ? "Research cancelled."
            : err.message
          : "Research failed.";
      set({ isRunning: false, abortController: null, error: message });
    }
  },
}));
