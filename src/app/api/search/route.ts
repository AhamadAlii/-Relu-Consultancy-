import { NextResponse } from "next/server";
import { findOfficialWebsite } from "@/services/serper";
import { isUrl, normalizeUrl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { query } = (await req.json()) as { query?: string };
    if (!query || !query.trim()) {
      return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    // If the user already provided a URL, just normalize it.
    if (isUrl(query)) {
      return NextResponse.json({ website: normalizeUrl(query), fromUrl: true });
    }

    const website = await findOfficialWebsite(query.trim());
    if (!website) {
      return NextResponse.json(
        { error: "Could not find an official website for that company." },
        { status: 404 },
      );
    }
    return NextResponse.json({ website, fromUrl: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
