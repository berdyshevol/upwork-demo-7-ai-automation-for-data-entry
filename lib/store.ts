// In-memory store for the most recent run. Vercel serverless cold starts can
// wipe this — that's acceptable for a demo. The dashboard also mirrors to
// localStorage so client refreshes stay populated.

export type ScrapedRow = {
  caseNumber: string;
  filedDate: string;
  partyName: string;
  status: string;
  charge: string;
  ok: true;
};
export type ErrorRow = {
  caseNumber: string;
  ok: false;
  error: string;
};
export type ResultRow = ScrapedRow | ErrorRow;

export type Run = {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  fromCase: number;
  toCase: number;
  status: "running" | "complete" | "error";
  rows: ResultRow[];
};

const g = globalThis as unknown as { __lastRun?: Run | null };

export function getLastRun(): Run | null {
  return g.__lastRun ?? null;
}

export function setLastRun(run: Run): void {
  g.__lastRun = run;
}
