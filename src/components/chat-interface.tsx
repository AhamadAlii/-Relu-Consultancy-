"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Send,
  Sparkles,
  Search,
  Building2,
  Loader2,
  AlertCircle,
  Square,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ModelSelector } from "@/components/model-selector";
import { ProgressTimeline } from "@/components/progress-timeline";
import { ResultCard } from "@/components/result-card";
import { useResearchStore } from "@/store/research";
import { useSettingsStore } from "@/store/settings";

const EXAMPLES = ["Microsoft", "Tesla", "Stripe", "https://vercel.com"];

export function ChatInterface() {
  const {
    isRunning,
    stages,
    streamingText,
    error,
    abortController,
    runResearch,
    activeConversation,
    liveUsage,
  } = useResearchStore();
  const { selectedModel } = useSettingsStore();

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const convo = activeConversation();
  const messages = convo?.messages ?? [];

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, streamingText, isRunning]);

  async function submit(query: string) {
    const q = query.trim();
    if (!q || isRunning) return;
    setInput("");
    await runResearch(q, selectedModel);
  }

  const showEmpty = messages.length === 0 && !isRunning && !error;

  return (
    <div className="flex h-full flex-col">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto w-full max-w-3xl space-y-6">
          {showEmpty && <EmptyState onPick={submit} />}

          {messages.map((m) => (
            <div key={m.id}>
              {m.role === "user" ? (
                <div className="flex justify-end">
                  <div className="flex items-center gap-2 rounded-2xl rounded-br-md bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-emerald-500/20">
                    <Search className="h-3.5 w-3.5" />
                    {m.content}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {m.artifacts ? (
                    <ResultCard
                      artifacts={m.artifacts}
                      onRerun={() => submit(m.artifacts!.report.companyName || m.content)}
                    />
                  ) : (
                    <div className="prose prose-sm max-w-none text-slate-700 dark:prose-invert dark:text-slate-300">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Live run */}
          <AnimatePresence>
            {isRunning && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                <ProgressTimeline stages={stages} />

                {streamingText && (
                  <div className="rounded-2xl border border-slate-200/60 bg-white/70 p-4 backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/60">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI is analyzing…
                      {liveUsage && (
                        <span className="ml-auto font-normal text-slate-400">
                          {liveUsage.total_tokens.toLocaleString()} tokens
                        </span>
                      )}
                    </div>
                    <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {streamingText.slice(-1200)}
                      <span className="animate-pulse">▋</span>
                    </pre>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Input bar */}
      <div className="border-t border-slate-200/60 bg-white/60 px-4 py-4 backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/50">
        <div className="mx-auto w-full max-w-3xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="relative flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-slate-800/80"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(input);
                }
              }}
              rows={1}
              disabled={isRunning}
              placeholder="Enter a company name or website URL…"
              className="min-h-[40px] max-h-32 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
            {isRunning ? (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="shrink-0"
                onClick={() => abortController?.abort()}
                aria-label="Stop"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                className="shrink-0"
                disabled={!input.trim()}
                aria-label="Send"
              >
                {isRunning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            )}
          </form>

          <div className="mt-2 flex items-center justify-between gap-2">
            <ModelSelector disabled={isRunning} />
            <span className="text-[10px] text-slate-400">
              Enter to send • Shift+Enter for newline
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center py-16 text-center"
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30">
        <Building2 className="h-8 w-8 text-white" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Company Research Assistant
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Enter any company name or website URL. I&apos;ll crawl their site, gather public
        data, analyze it with AI, find competitors, and generate a downloadable PDF report.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => onPick(ex)}
            className="rounded-full border border-slate-200 bg-white/70 px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition-colors hover:border-emerald-300 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-emerald-500/40"
          >
            {ex}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
