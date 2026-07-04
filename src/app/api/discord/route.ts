import { NextResponse } from "next/server";
import { generateReportPdf } from "@/services/pdf";
import { sendReportToDiscord } from "@/services/discord";
import type { CompanyReport } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface DiscordRequestBody {
  report?: CompanyReport;
  applicantName?: string;
  applicantEmail?: string;
  botToken?: string;
  channelId?: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DiscordRequestBody;
    const { report, applicantName, applicantEmail } = body;

    // Prefer explicit values from the request; fall back to server env vars.
    const botToken = body.botToken || process.env.DISCORD_BOT_TOKEN || "";
    const channelId = body.channelId || process.env.DISCORD_CHANNEL_ID || "";

    if (!report || !report.companyName) {
      return NextResponse.json({ error: "report is required" }, { status: 400 });
    }
    if (!botToken || !channelId) {
      return NextResponse.json(
        {
          error:
            "Discord bot token and channel ID are required (set them in Settings or env).",
        },
        { status: 400 },
      );
    }

    const pdf = await generateReportPdf(report);

    await sendReportToDiscord({
      botToken,
      channelId,
      applicantName: applicantName ?? "",
      applicantEmail: applicantEmail ?? "",
      companyName: report.companyName,
      website: report.website,
      pdf,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Discord send failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
