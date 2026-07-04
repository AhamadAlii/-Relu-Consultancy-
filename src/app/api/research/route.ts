import { crawlWebsite } from "@/services/crawler";
import { findOfficialWebsite, gatherCompanyInsights } from "@/services/serper";
import {
  buildResearchPayload,
  parseReport,
  streamChatCompletion,
} from "@/services/openrouter";
import type { ResearchEvent } from "@/types";
import { getDomain, isUrl, normalizeUrl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const { query, model } = (await req.json()) as {
    query?: string;
    model?: string;
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ResearchEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };

      try {
        if (!query || !query.trim()) {
          send({ type: "error", message: "Query is required." });
          controller.close();
          return;
        }
        if (!model) {
          send({ type: "error", message: "A model must be selected." });
          controller.close();
          return;
        }

        // --- Stage 1 & 2: resolve website --------------------------------
        let website: string;
        let companyGuess: string;

        if (isUrl(query)) {
          website = normalizeUrl(query);
          companyGuess = getDomain(website);
          send({ type: "stage", id: "searching", status: "done", detail: "URL provided" });
          send({
            type: "stage",
            id: "finding-website",
            status: "done",
            detail: website,
          });
        } else {
          companyGuess = query.trim();
          send({
            type: "stage",
            id: "searching",
            status: "active",
            detail: `Searching for “${companyGuess}”`,
          });
          const found = await findOfficialWebsite(companyGuess);
          send({ type: "stage", id: "searching", status: "done" });
          if (!found) {
            send({
              type: "error",
              message: "Could not find an official website for that company.",
            });
            controller.close();
            return;
          }
          website = normalizeUrl(found);
          send({
            type: "stage",
            id: "finding-website",
            status: "done",
            detail: website,
          });
        }

        // --- Stage 3 & 4: crawl + serper (parallel) ----------------------
        send({ type: "stage", id: "crawling", status: "active", detail: website });
        send({ type: "stage", id: "researching", status: "active" });

        const [crawl, serper] = await Promise.all([
          crawlWebsite(website).then((c) => {
            send({
              type: "stage",
              id: "crawling",
              status: "done",
              detail: `${c.stats.pagesCrawled} pages crawled`,
            });
            send({
              type: "stage",
              id: "extracting",
              status: "done",
              detail: `${c.stats.wordCount.toLocaleString()} words extracted`,
            });
            return c;
          }),
          gatherCompanyInsights(companyGuess, website).then((s) => {
            send({ type: "stage", id: "researching", status: "done" });
            return s;
          }),
        ]);

        send({ type: "meta", crawl, serper });

        // --- Stage 5 & 6: AI analysis (streaming) ------------------------
        send({ type: "stage", id: "ai-analysis", status: "active", detail: model });
        send({ type: "stage", id: "finding-competitors", status: "active" });

        const payload = buildResearchPayload(crawl, serper);
        const { text, usage } = await streamChatCompletion(model, payload, {
          onToken: (t) => send({ type: "token", text: t }),
          onUsage: (u) => send({ type: "usage", usage: u }),
        });

        send({ type: "stage", id: "ai-analysis", status: "done" });
        send({ type: "stage", id: "finding-competitors", status: "done" });

        // --- Parse report ------------------------------------------------
        let report;
        try {
          report = parseReport(text);
        } catch {
          send({
            type: "error",
            message:
              "The AI response could not be parsed as JSON. Try re-running or a different model.",
          });
          controller.close();
          return;
        }

        // Backfill from crawl/serper if AI left blanks.
        if (!report.website) report.website = website;
        if (!report.companyName) report.companyName = companyGuess;
        if (!report.phone) report.phone = serper.phone ?? crawl.phones[0] ?? "";
        if (!report.email) report.email = crawl.emails[0] ?? "";
        if (!report.address) report.address = serper.address ?? "";

        if (usage) send({ type: "usage", usage });
        send({ type: "report", report });
        send({ type: "stage", id: "generating-pdf", status: "done" });
        send({ type: "stage", id: "completed", status: "done" });
        send({ type: "done" });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Research failed";
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
