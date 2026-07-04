"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Globe,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Package,
  Wrench,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Users,
  Target,
  Swords,
  Download,
  FileJson,
  FileText,
  Copy,
  Check,
  Send,
  RefreshCw,
  Cpu,
  Loader2,
  BarChart3,
} from "lucide-react";
import type { ResearchArtifacts } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { faviconUrl } from "@/lib/utils";
import { useSettingsStore } from "@/store/settings";

function ListSection({
  title,
  icon,
  items,
  color = "slate",
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  color?: "emerald" | "slate" | "red" | "amber" | "blue";
}) {
  if (!items?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <Badge key={i} color={color}>
            {item}
          </Badge>
        ))}
      </CardContent>
    </Card>
  );
}

function toMarkdown(a: ResearchArtifacts): string {
  const r = a.report;
  const list = (items: string[]) =>
    items.length ? items.map((i) => `- ${i}`).join("\n") : "_None_";
  return `# ${r.companyName} — Company Research Report

**Website:** ${r.website}
**Industry:** ${r.industry}
**Phone:** ${r.phone || "—"}
**Email:** ${r.email || "—"}
**Address:** ${r.address || "—"}

## Executive Summary
${r.summary}

## Business Model
${r.businessModel}

## Products
${list(r.products)}

## Services
${list(r.services)}

## Strengths
${list(r.strengths)}

## Weaknesses
${list(r.weaknesses)}

## Pain Points
${list(r.painPoints)}

## Target Customers
${list(r.targetCustomers)}

## Competitors
${
  r.competitors.length
    ? r.competitors
        .map((c) => `- **${c.name}** (${c.website})\n  - ${c.reason}`)
        .join("\n")
    : "_None_"
}

---
_Generated using AI Company Research Assistant • Model: ${a.model}_
`;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ResultCard({
  artifacts,
  onRerun,
}: {
  artifacts: ResearchArtifacts;
  onRerun?: () => void;
}) {
  const r = artifacts.report;
  const { applicantName, applicantEmail, discordBotToken, discordChannelId } =
    useSettingsStore();

  const [copied, setCopied] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [discordState, setDiscordState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [discordMsg, setDiscordMsg] = useState("");

  const logo = r.website ? faviconUrl(r.website, 64) : null;

  async function handlePdf(sendDiscord: boolean) {
    if (sendDiscord) {
      setDiscordState("sending");
      setDiscordMsg("");
      try {
        const res = await fetch("/api/discord", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            report: r,
            applicantName,
            applicantEmail,
            botToken: discordBotToken,
            channelId: discordChannelId,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send");
        setDiscordState("sent");
      } catch (err) {
        setDiscordState("error");
        setDiscordMsg(err instanceof Error ? err.message : "Failed to send");
      }
      return;
    }

    setPdfLoading(true);
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report: r }),
      });
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${r.companyName || "company"}-research-report.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      /* noop */
    } finally {
      setPdfLoading(false);
    }
  }

  const info = [
    { icon: <Globe className="h-3.5 w-3.5" />, label: "Website", value: r.website },
    { icon: <Phone className="h-3.5 w-3.5" />, label: "Phone", value: r.phone },
    { icon: <Mail className="h-3.5 w-3.5" />, label: "Email", value: r.email },
    { icon: <MapPin className="h-3.5 w-3.5" />, label: "Address", value: r.address },
    {
      icon: <Briefcase className="h-3.5 w-3.5" />,
      label: "Industry",
      value: r.industry,
    },
  ].filter((i) => i.value);

  const stats = artifacts.crawl;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-3"
    >
      {/* Header card */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-start">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              alt=""
              className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-500" />
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-slate-50">
                {r.companyName}
              </h2>
            </div>
            {r.industry && (
              <Badge color="emerald" className="mt-1.5">
                {r.industry}
              </Badge>
            )}
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {r.summary}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Company info */}
      {info.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <Building2 className="h-4 w-4 text-emerald-500" />
              Company Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {info.map((i) => (
              <div key={i.label} className="flex items-start gap-2 text-xs">
                <span className="mt-0.5 text-emerald-500">{i.icon}</span>
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {i.label}:
                </span>
                {i.label === "Website" ? (
                  <a
                    href={r.website}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    {i.value}
                  </a>
                ) : (
                  <span className="text-slate-700 dark:text-slate-200">{i.value}</span>
                )}
              </div>
            ))}
            {r.businessModel && (
              <div className="flex items-start gap-2 text-xs sm:col-span-2">
                <span className="mt-0.5 text-emerald-500">
                  <Target className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Business Model:
                </span>
                <span className="text-slate-700 dark:text-slate-200">
                  {r.businessModel}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <ListSection
          title="Products"
          icon={<Package className="h-4 w-4 text-emerald-500" />}
          items={r.products}
          color="emerald"
        />
        <ListSection
          title="Services"
          icon={<Wrench className="h-4 w-4 text-blue-500" />}
          items={r.services}
          color="blue"
        />
        <ListSection
          title="Strengths"
          icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
          items={r.strengths}
          color="emerald"
        />
        <ListSection
          title="Weaknesses"
          icon={<TrendingDown className="h-4 w-4 text-red-500" />}
          items={r.weaknesses}
          color="red"
        />
        <ListSection
          title="Pain Points"
          icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
          items={r.painPoints}
          color="amber"
        />
        <ListSection
          title="Target Customers"
          icon={<Users className="h-4 w-4 text-blue-500" />}
          items={r.targetCustomers}
          color="blue"
        />
      </div>

      {/* Competitors */}
      {r.competitors?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <Swords className="h-4 w-4 text-emerald-500" />
              Competitors
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {r.competitors.map((c, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200/60 bg-slate-50/50 p-3 dark:border-slate-700/50 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {c.name}
                  </span>
                  {c.website && (
                    <a
                      href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      Visit
                    </a>
                  )}
                </div>
                {c.website && (
                  <p className="truncate text-[11px] text-slate-400">{c.website}</p>
                )}
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {c.reason}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Crawl statistics */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>
              <BarChart3 className="h-4 w-4 text-emerald-500" />
              Research Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Pages Visited" value={stats.stats.pagesVisited} />
            <Stat label="Pages Crawled" value={stats.stats.pagesCrawled} />
            <Stat label="Words Extracted" value={stats.stats.wordCount.toLocaleString()} />
            <Stat
              label="AI Tokens"
              value={artifacts.usage?.total_tokens?.toLocaleString() ?? "—"}
            />
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardContent className="flex flex-wrap gap-2 pt-5">
          <Button onClick={() => handlePdf(false)} disabled={pdfLoading}>
            {pdfLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download PDF
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              navigator.clipboard.writeText(toMarkdown(artifacts));
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy Report"}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              download(
                `${r.companyName || "company"}-report.md`,
                toMarkdown(artifacts),
                "text/markdown",
              )
            }
          >
            <FileText className="h-4 w-4" />
            Markdown
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              download(
                `${r.companyName || "company"}-report.json`,
                JSON.stringify(r, null, 2),
                "application/json",
              )
            }
          >
            <FileJson className="h-4 w-4" />
            JSON
          </Button>
          <Button
            variant="outline"
            onClick={() => handlePdf(true)}
            disabled={discordState === "sending"}
          >
            {discordState === "sending" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {discordState === "sent" ? "Sent to Discord" : "Send to Discord"}
          </Button>
          {onRerun && (
            <Button variant="ghost" onClick={onRerun}>
              <RefreshCw className="h-4 w-4" />
              Re-run
            </Button>
          )}
        </CardContent>
        {discordState === "error" && (
          <p className="px-5 pb-4 text-xs text-red-500">{discordMsg}</p>
        )}
        <div className="flex items-center gap-1.5 px-5 pb-4 text-[11px] text-slate-400">
          <Cpu className="h-3 w-3" />
          Model: {artifacts.model}
        </div>
      </Card>
    </motion.div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-slate-50/60 p-3 text-center dark:bg-slate-800/40">
      <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
        {value}
      </div>
      <div className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </div>
    </div>
  );
}
