import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseOutcome } from "@/lib/cases";

export const runtime = "nodejs";

export default async function CasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const num = Number(id);
  if (!Number.isInteger(num) || num <= 0) notFound();
  const outcome = getCaseOutcome(num);

  if (outcome.kind === "not_found") {
    // Page bodies for missing records — scraper detects via the marker
    // attribute, mirroring what real portals do (200 OK + error message).
    return (
      <div className="card max-w-2xl mx-auto mt-6" data-portal-error="not-found">
        <h1 className="text-lg font-semibold">Case not found</h1>
        <p className="text-sm text-slate-400 mt-1">
          No record exists for case index {num} in the public registry.
        </p>
      </div>
    );
  }
  if (outcome.kind === "sealed") {
    return (
      <div className="card max-w-2xl mx-auto mt-6" data-portal-error="sealed">
        <h1 className="text-lg font-semibold">Sealed record</h1>
        <p className="text-sm text-slate-400 mt-1">
          Case {num} has been sealed by court order and is not viewable.
        </p>
      </div>
    );
  }

  const r = outcome.record;
  return (
    <div className="card max-w-2xl mx-auto mt-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Case file
          </div>
          <h1
            data-field="case-number"
            className="text-2xl font-semibold mt-1 font-mono"
          >
            {r.caseNumber}
          </h1>
        </div>
        <span data-field="status" className="badge-ok">
          {r.status}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4 mt-6">
        <div>
          <dt className="label">Filed date</dt>
          <dd data-field="filed-date" className="text-sm">
            {r.filedDate}
          </dd>
        </div>
        <div>
          <dt className="label">Party name</dt>
          <dd data-field="party-name" className="text-sm">
            {r.partyName}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="label">Charge / matter</dt>
          <dd data-field="charge" className="text-sm">
            {r.charge}
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex items-center gap-2 text-sm">
        <Link
          href={`/mock-portal/case/${num - 1}`}
          className="btn-ghost"
        >
          ← Prev
        </Link>
        <Link
          href={`/mock-portal/case/${num + 1}`}
          className="btn-ghost"
        >
          Next →
        </Link>
      </div>
    </div>
  );
}
