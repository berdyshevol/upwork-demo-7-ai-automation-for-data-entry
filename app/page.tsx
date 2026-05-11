"use client";

import { useEffect, useRef, useState } from "react";
import type { ResultRow, Run } from "@/lib/store";

type Phase = "idle" | "login" | "scraping" | "complete" | "error";

const LS_KEY = "case-scraper:last-run";

export default function Dashboard() {
  const [fromCase, setFromCase] = useState(1001);
  const [toCase, setToCase] = useState(1010);
  const [phase, setPhase] = useState<Phase>("idle");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [meta, setMeta] = useState<{
    startedAt: string | null;
    finishedAt: string | null;
    fromCase: number;
    toCase: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Restore last run from server, then localStorage as a fallback (handles
  // serverless cold starts that wiped in-memory state).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/results");
        const data = (await res.json()) as { run: Run | null };
        if (cancelled) return;
        if (data.run) {
          applyRun(data.run);
          return;
        }
      } catch {
        /* ignore */
      }
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw || cancelled) return;
        applyRun(JSON.parse(raw) as Run);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function applyRun(run: Run) {
    setRows(run.rows);
    setProgress({ done: run.rows.length, total: run.toCase - run.fromCase + 1 });
    setMeta({
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      fromCase: run.fromCase,
      toCase: run.toCase,
    });
    setFromCase(run.fromCase);
    setToCase(run.toCase);
    setPhase(
      run.status === "complete"
        ? "complete"
        : run.status === "error"
          ? "error"
          : "idle",
    );
    setStatusMsg(
      run.status === "complete" ? "Restored last run from server." : "",
    );
  }

  async function startRun() {
    if (toCase < fromCase) {
      setErrorMsg("toCase must be ≥ fromCase");
      return;
    }
    setErrorMsg(null);
    setRows([]);
    setProgress({ done: 0, total: toCase - fromCase + 1 });
    setMeta({
      startedAt: new Date().toISOString(),
      finishedAt: null,
      fromCase,
      toCase,
    });
    setPhase("login");
    setStatusMsg("Connecting…");

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    let res: Response;
    try {
      res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fromCase, toCase }),
        signal: ac.signal,
      });
    } catch (e) {
      setPhase("error");
      setErrorMsg(e instanceof Error ? e.message : "request failed");
      return;
    }

    if (!res.ok || !res.body) {
      const text = await res.text();
      setPhase("error");
      setErrorMsg(text || `HTTP ${res.status}`);
      return;
    }

    // Parse SSE stream by hand — keeps deps minimal.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const accumulated: ResultRow[] = [];

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";
      for (const evt of events) {
        const lines = evt.split("\n");
        let eventName = "message";
        let dataStr = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) eventName = line.slice(7).trim();
          else if (line.startsWith("data: ")) dataStr += line.slice(6);
        }
        if (!dataStr) continue;
        const data = JSON.parse(dataStr);
        if (eventName === "status") {
          setPhase(data.phase as Phase);
          setStatusMsg(data.message ?? "");
          if (typeof data.total === "number") {
            setProgress((p) => ({ done: p.done, total: data.total }));
          }
        } else if (eventName === "row") {
          accumulated.push(data.row as ResultRow);
          setRows([...accumulated]);
          setProgress({ done: data.index, total: data.total });
        } else if (eventName === "done") {
          setPhase("complete");
          setStatusMsg(
            `Done — ${data.okCount} parsed, ${data.errCount} errored.`,
          );
          setMeta((m) =>
            m ? { ...m, finishedAt: data.finishedAt } : m,
          );
        } else if (eventName === "error") {
          setPhase("error");
          setErrorMsg(data.message ?? "scrape failed");
        }
      }
    }

    // Mirror to localStorage so client refresh stays populated even if the
    // serverless container was recycled.
    try {
      const finalRun: Run = {
        id: "client_" + Date.now().toString(36),
        startedAt: meta?.startedAt ?? new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        fromCase,
        toCase,
        status: "complete",
        rows: accumulated,
      };
      localStorage.setItem(LS_KEY, JSON.stringify(finalRun));
    } catch {
      /* ignore */
    }
  }

  const okCount = rows.filter((r) => r.ok).length;
  const errCount = rows.filter((r) => !r.ok).length;
  const pct =
    progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;
  const running = phase === "login" || phase === "scraping";

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">
          Case scraper dashboard
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-2xl">
          Logs into a portal, walks a sequential case-number range, parses
          fields out of each record page, and produces a clean tabular dataset
          you can export. The portal in this demo is faked under{" "}
          <code className="text-slate-300">/mock-portal</code> so the workflow
          is end-to-end runnable without secrets.
        </p>
      </section>

      <section className="card">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto] gap-3 items-end">
          <div>
            <label className="label">From case #</label>
            <input
              className="input"
              type="number"
              min={1}
              value={fromCase}
              onChange={(e) => setFromCase(Number(e.target.value))}
              disabled={running}
            />
          </div>
          <div>
            <label className="label">To case #</label>
            <input
              className="input"
              type="number"
              min={1}
              value={toCase}
              onChange={(e) => setToCase(Number(e.target.value))}
              disabled={running}
            />
          </div>
          <button
            className="btn-primary"
            onClick={startRun}
            disabled={running}
          >
            {running ? "Running…" : "Run scrape"}
          </button>
          <a
            className="btn-ghost"
            href="/api/results.csv"
            download
            aria-disabled={rows.length === 0}
          >
            Export CSV
          </a>
        </div>
        {errorMsg && (
          <div className="mt-3 text-sm text-rose-400">{errorMsg}</div>
        )}
      </section>

      <section className="card">
        <div className="flex items-center justify-between text-sm">
          <div className="text-slate-300">
            {phase === "idle" && !rows.length && "Idle. Enter a range and click Run."}
            {phase === "idle" && rows.length > 0 && statusMsg}
            {phase === "login" && (statusMsg || "Authenticating…")}
            {phase === "scraping" &&
              (statusMsg || `Scraping ${progress.done}/${progress.total}…`)}
            {phase === "complete" && statusMsg}
            {phase === "error" && (errorMsg || "Failed.")}
          </div>
          <div className="text-slate-400 tabular-nums">
            {progress.done}/{progress.total || "—"} ({pct}%)
          </div>
        </div>
        <div className="mt-3 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all ${
              phase === "error"
                ? "bg-rose-500"
                : phase === "complete"
                  ? "bg-emerald-500"
                  : "bg-accent"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {(rows.length > 0 || meta) && (
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
            {meta?.startedAt && (
              <span>
                Started: {new Date(meta.startedAt).toLocaleString()}
              </span>
            )}
            {meta?.finishedAt && (
              <span>
                Finished: {new Date(meta.finishedAt).toLocaleString()}
              </span>
            )}
            {okCount > 0 && (
              <span className="text-emerald-300">{okCount} parsed</span>
            )}
            {errCount > 0 && (
              <span className="text-rose-300">{errCount} errored</span>
            )}
          </div>
        )}
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Results</h2>
          <span className="text-xs text-slate-500">
            {rows.length} row{rows.length === 1 ? "" : "s"}
          </span>
        </div>
        {rows.length === 0 ? (
          <div className="text-sm text-slate-500 py-6 text-center">
            No rows yet. Try a range like <code>1001–1010</code> — case 1004 and
            1007 will demonstrate per-row error handling.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <th className="py-2 pr-4">Case #</th>
                  <th className="py-2 pr-4">Filed</th>
                  <th className="py-2 pr-4">Party</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Charge</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={i}
                    className="border-b border-slate-800/60 last:border-0"
                  >
                    {r.ok ? (
                      <>
                        <td className="py-2 pr-4 font-mono text-xs">
                          {r.caseNumber}
                        </td>
                        <td className="py-2 pr-4 tabular-nums">
                          {r.filedDate}
                        </td>
                        <td className="py-2 pr-4">{r.partyName}</td>
                        <td className="py-2 pr-4">
                          <span className="badge-ok">{r.status}</span>
                        </td>
                        <td className="py-2 pr-4 text-slate-300">
                          {r.charge}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 pr-4 font-mono text-xs text-slate-400">
                          {r.caseNumber}
                        </td>
                        <td className="py-2 pr-4" colSpan={4}>
                          <span className="badge-err mr-2">error</span>
                          <span className="text-slate-300">{r.error}</span>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
