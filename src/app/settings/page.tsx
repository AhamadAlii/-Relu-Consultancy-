"use client";

import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Save, Check, User, Mail, Bot, Hash, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModelSelector } from "@/components/model-selector";
import { useSettingsStore } from "@/store/settings";
import type { AppSettings } from "@/types";

export default function SettingsPage() {
  const store = useSettingsStore();
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const { register, handleSubmit, reset } = useForm<AppSettings>({
    defaultValues: {
      applicantName: "",
      applicantEmail: "",
      discordBotToken: "",
      discordChannelId: "",
      selectedModel: store.selectedModel,
    },
  });

  // Hydrate form from persisted store on mount.
  useEffect(() => {
    reset({
      applicantName: store.applicantName,
      applicantEmail: store.applicantEmail,
      discordBotToken: store.discordBotToken,
      discordChannelId: store.discordChannelId,
      selectedModel: store.selectedModel,
    });
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onSubmit(values: AppSettings) {
    store.setSettings({
      applicantName: values.applicantName,
      applicantEmail: values.applicantEmail,
      discordBotToken: values.discordBotToken,
      discordChannelId: values.discordChannelId,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  if (!hydrated) return null;

  return (
    <div className="h-full overflow-y-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto w-full max-w-2xl space-y-4"
      >
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Configure your applicant profile, Discord delivery, and default AI model.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>
                <User className="h-4 w-4 text-emerald-500" />
                Applicant Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <User className="h-3 w-3" /> Applicant Name
                </label>
                <Input placeholder="Jane Doe" {...register("applicantName")} />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Mail className="h-3 w-3" /> Applicant Email
                </label>
                <Input
                  type="email"
                  placeholder="jane@example.com"
                  {...register("applicantEmail")}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <Bot className="h-4 w-4 text-emerald-500" />
                Discord Delivery
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Bot className="h-3 w-3" /> Discord Bot Token
                </label>
                <Input
                  type="password"
                  placeholder="Leave blank to use server env var"
                  {...register("discordBotToken")}
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Hash className="h-3 w-3" /> Discord Channel ID
                </label>
                <Input
                  placeholder="Leave blank to use server env var"
                  {...register("discordChannelId")}
                />
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  If you leave these blank, the server will fall back to the{" "}
                  <code>DISCORD_BOT_TOKEN</code> and <code>DISCORD_CHANNEL_ID</code>{" "}
                  environment variables. After a report is generated, click
                  &quot;Send to Discord&quot; to deliver the PDF with your applicant info.
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Default AI Model</CardTitle>
            </CardHeader>
            <CardContent>
              <ModelSelector />
              <p className="mt-2 text-xs text-slate-400">
                The selected model is saved automatically and used for new research.
              </p>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit">
              {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saved ? "Saved" : "Save Settings"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
