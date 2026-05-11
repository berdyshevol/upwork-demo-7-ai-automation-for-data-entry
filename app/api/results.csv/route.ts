import { getLastRun } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(v: string): string {
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export async function GET() {
  const run = getLastRun();
  const header = ["case_number", "filed_date", "party_name", "status", "charge", "error"];
  const lines = [header.join(",")];
  if (run) {
    for (const row of run.rows) {
      if (row.ok) {
        lines.push(
          [row.caseNumber, row.filedDate, row.partyName, row.status, row.charge, ""]
            .map(csvCell)
            .join(","),
        );
      } else {
        lines.push(
          [row.caseNumber, "", "", "", "", row.error].map(csvCell).join(","),
        );
      }
    }
  }
  const body = lines.join("\n") + "\n";
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="case-scraper-${run?.id ?? "empty"}.csv"`,
    },
  });
}
