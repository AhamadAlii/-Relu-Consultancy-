"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Plus,
  MessageSquare,
  Settings,
  Trash2,
  Building2,
  MessageCircle,
} from "lucide-react";
import { useResearchStore } from "@/store/research";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn, truncate } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const {
    conversations,
    activeId,
    newConversation,
    selectConversation,
    deleteConversation,
  } = useResearchStore();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200/60 bg-white/50 backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-900/50">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-md shadow-emerald-500/30">
          <Building2 className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
          Research AI
        </span>
      </div>

      <div className="px-3">
        <Link href="/" onClick={() => newConversation()}>
          <button className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-emerald-500/40">
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </Link>
      </div>

      {/* Conversations */}
      <div className="mt-4 flex-1 overflow-y-auto px-3">
        <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Recent
        </p>
        <div className="space-y-1">
          {conversations.length === 0 && (
            <p className="px-1 text-xs text-slate-400">No research yet.</p>
          )}
          {conversations.map((c) => (
            <motion.div
              key={c.id}
              layout
              className={cn(
                "group flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors",
                c.id === activeId && pathname === "/"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
              )}
            >
              <Link
                href="/"
                onClick={() => selectConversation(c.id)}
                className="flex min-w-0 flex-1 items-center gap-2"
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{truncate(c.title, 22)}</span>
              </Link>
              <button
                onClick={() => deleteConversation(c.id)}
                className="shrink-0 opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
                aria-label="Delete conversation"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Footer nav */}
      <div className="space-y-1 border-t border-slate-200/60 p-3 dark:border-slate-700/50">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
            pathname === "/settings"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
        <a
          href="https://discord.com/developers/applications"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <MessageCircle className="h-4 w-4" />
          Discord
        </a>
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="text-[10px] text-slate-400">Theme</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
