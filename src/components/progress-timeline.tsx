"use client";

import { motion } from "framer-motion";
import { Check, Loader2, Circle, AlertCircle } from "lucide-react";
import type { ResearchStage } from "@/types";
import { cn } from "@/lib/utils";

export function ProgressTimeline({ stages }: { stages: ResearchStage[] }) {
  const doneCount = stages.filter((s) => s.status === "done").length;
  const progress = Math.round((doneCount / stages.length) * 100);

  return (
    <div className="rounded-2xl border border-slate-200/60 bg-white/70 p-4 backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/60">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Research progress
        </span>
        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {progress}%
        </span>
      </div>

      <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <motion.div
          className="h-full rounded-full bg-emerald-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "easeOut", duration: 0.4 }}
        />
      </div>

      <ol className="space-y-1.5">
        {stages.map((stage) => (
          <li key={stage.id} className="flex items-center gap-2.5 text-xs">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              {stage.status === "done" && (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              )}
              {stage.status === "active" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
              )}
              {stage.status === "pending" && (
                <Circle className="h-2.5 w-2.5 text-slate-300 dark:text-slate-600" />
              )}
              {stage.status === "error" && (
                <AlertCircle className="h-3.5 w-3.5 text-red-500" />
              )}
            </span>
            <span
              className={cn(
                "font-medium",
                stage.status === "done" && "text-slate-700 dark:text-slate-300",
                stage.status === "active" && "text-emerald-600 dark:text-emerald-400",
                stage.status === "pending" && "text-slate-400 dark:text-slate-500",
                stage.status === "error" && "text-red-500",
              )}
            >
              {stage.label}
            </span>
            {stage.detail && (
              <span className="truncate text-[10px] text-slate-400">
                {stage.detail}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
