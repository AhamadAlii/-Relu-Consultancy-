import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppSettings } from "@/types";

interface SettingsState extends AppSettings {
  setSettings: (partial: Partial<AppSettings>) => void;
}

export const DEFAULT_MODEL = "openai/gpt-4o-mini";

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      applicantName: "",
      applicantEmail: "",
      discordBotToken: "",
      discordChannelId: "",
      selectedModel: DEFAULT_MODEL,
      setSettings: (partial) => set((state) => ({ ...state, ...partial })),
    }),
    { name: "cra-settings" },
  ),
);
