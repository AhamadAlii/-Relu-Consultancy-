import { NextResponse } from "next/server";
import { crawlWebsite } from "@/services/crawler";
import { isUrl, normalizeUrl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { url } = (await req.json()) as { url?: string };
    if (!url || !isUrl(url)) {
      return NextResponse.json({ error: "A valid url is required" }, { status: 400 });
    }
    const result = await crawlWebsite(normalizeUrl(url));
    return NextResponse.json({ crawl: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Crawl failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
