import { generateReportPdf } from "@/services/pdf";
import type { CompanyReport } from "@/types";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const { report } = (await req.json()) as { report?: CompanyReport };
    if (!report || !report.companyName) {
      return new Response(JSON.stringify({ error: "report is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const pdf = await generateReportPdf(report);
    const fileName = `${slugify(report.companyName)}-research-report.pdf`;

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(pdf.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "PDF generation failed";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
