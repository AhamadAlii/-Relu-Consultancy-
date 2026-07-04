"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Cpu, Search } from "lucide-react";
import type { OpenRouterModel } from "@/types";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/store/settings";

export function ModelSelector({ disabled }: { disabled?: boolean }) {
  const { selectedModel, setSettings } = useSettingsStore();
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/models")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.models) setModels(d.models);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const filtered = useMemo(() => {
    const q = filter.toLowerCase();
    return models.filter(
      (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
    );
  }, [models, filter]);

  const current = models.find((m) => m.id === selectedModel);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 min-w-[180px] max-w-[240px] items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-700/60",
        )}
      >
        <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        <span className="truncate">{current?.name ?? selectedModel}</span>
        <ChevronsUpDown className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" />
      </button>

      {open && (
        <div className="absolute bottom-full z-50 mb-2 max-h-80 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              autoFocus
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search models…"
              className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
            />
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {loading && (
              <div className="px-3 py-2 text-xs text-slate-400">Loading models…</div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-slate-400">No models found.</div>
            )}
            {filtered.slice(0, 100).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSettings({ selectedModel: m.id });
                  setOpen(false);
                  setFilter("");
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Check
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-emerald-500",
                    m.id === selectedModel ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="flex flex-col">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {m.name}
                  </span>
                  <span className="text-[10px] text-slate-400">{m.id}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
