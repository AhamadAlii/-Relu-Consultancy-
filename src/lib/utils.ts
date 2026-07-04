import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Detect whether a string looks like a URL. */
export function isUrl(input: string): boolean {
  const trimmed = input.trim();
  return /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/.*)?$/i.test(trimmed);
}

/** Normalize user input into a full https URL. */
export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  // Strip trailing slash for consistency
  return url.replace(/\/+$/, "");
}

/** Get the origin (protocol + host) of a URL, or null if invalid. */
export function getOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/** Get a hostname without www. */
export function getDomain(url: string): string {
  try {
    return new URL(normalizeUrl(url)).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Google favicon service URL for a domain. */
export function faviconUrl(url: string, size = 64): string {
  const domain = getDomain(url);
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
}

// Extraction regexes
export const EMAIL_REGEX =
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
export const PHONE_REGEX =
  /(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/g;

export function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_REGEX) ?? [];
  return unique(
    matches
      .map((m) => m.toLowerCase())
      .filter(
        (m) =>
          !m.endsWith(".png") &&
          !m.endsWith(".jpg") &&
          !m.endsWith(".jpeg") &&
          !m.endsWith(".gif") &&
          !m.endsWith(".webp") &&
          !m.endsWith(".svg"),
      ),
  );
}

export function extractPhones(text: string): string[] {
  const matches = text.match(PHONE_REGEX) ?? [];
  return unique(
    matches
      .map((m) => m.trim())
      .filter((m) => m.replace(/\D/g, "").length >= 7 && m.replace(/\D/g, "").length <= 15),
  );
}

export function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + "…";
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Simple retry wrapper with exponential backoff. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  { retries = 2, delayMs = 500 }: { retries?: number; delayMs?: number } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, delayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastErr;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
