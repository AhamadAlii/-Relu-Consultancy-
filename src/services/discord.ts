import { slugify } from "@/lib/utils";

interface DiscordSendParams {
  botToken: string;
  channelId: string;
  applicantName: string;
  applicantEmail: string;
  companyName: string;
  website: string;
  pdf: Buffer;
}

/**
 * Send a report to a Discord channel using the Bot REST API (multipart upload).
 * We use the raw REST endpoint rather than discord.js gateway to keep it
 * serverless-friendly (no persistent connection required).
 */
export async function sendReportToDiscord(params: DiscordSendParams): Promise<void> {
  const {
    botToken,
    channelId,
    applicantName,
    applicantEmail,
    companyName,
    website,
    pdf,
  } = params;

  if (!botToken || !channelId) {
    throw new Error("Discord bot token and channel ID are required.");
  }

  const content = [
    "**📊 New Company Research Report**",
    `**Applicant Name:** ${applicantName || "N/A"}`,
    `**Applicant Email:** ${applicantEmail || "N/A"}`,
    `**Company:** ${companyName || "N/A"}`,
    `**Website:** ${website || "N/A"}`,
  ].join("\n");

  const fileName = `${slugify(companyName || "company")}-research-report.pdf`;

  const form = new FormData();
  form.append(
    "payload_json",
    JSON.stringify({
      content,
      attachments: [{ id: 0, filename: fileName }],
    }),
  );
  form.append(
    "files[0]",
    new Blob([new Uint8Array(pdf)], { type: "application/pdf" }),
    fileName,
  );

  const res = await fetch(
    `https://discord.com/api/v10/channels/${channelId}/messages`,
    {
      method: "POST",
      headers: { Authorization: `Bot ${botToken}` },
      body: form,
    },
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Discord send failed (${res.status}): ${body.slice(0, 300)}`,
    );
  }
}
