import { fetchAndParseCase, login } from "@/lib/scraper";
import { setLastRun, type Run, type ResultRow } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_RANGE = 50;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    fromCase?: number;
    toCase?: number;
  };
  const fromCase = Number(body.fromCase);
  const toCase = Number(body.toCase);

  if (
    !Number.isInteger(fromCase) ||
    !Number.isInteger(toCase) ||
    fromCase < 1 ||
    toCase < fromCase
  ) {
    return new Response(
      JSON.stringify({ error: "Invalid range; need integer fromCase ≤ toCase ≥ 1" }),
      { status: 400, headers: { "content-type": "application/json" } },
    );
  }
  if (toCase - fromCase + 1 > MAX_RANGE) {
    return new Response(
      JSON.stringify({ error: `Demo limit: max ${MAX_RANGE} cases per run` }),
      { status: 400, headers: { "content-type": "application/json" } },
    );
  }

  const baseUrl = new URL(req.url).origin;

  const run: Run = {
    id: "run_" + Date.now().toString(36),
    startedAt: new Date().toISOString(),
    finishedAt: null,
    fromCase,
    toCase,
    status: "running",
    rows: [],
  };
  setLastRun(run);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      };
      const total = toCase - fromCase + 1;

      try {
        send("status", { phase: "login", message: "Authenticating to portal…" });
        const session = await login(baseUrl);
        send("status", {
          phase: "scraping",
          message: `Logged in. Fetching ${total} cases…`,
          total,
        });

        let i = 0;
        for (let n = fromCase; n <= toCase; n++) {
          // Tiny stagger so the UI progress feels real on a beefy machine.
          await new Promise((r) => setTimeout(r, 120));
          let row: ResultRow;
          try {
            row = await fetchAndParseCase(baseUrl, session, n);
          } catch (e) {
            row = {
              ok: false,
              caseNumber: String(n),
              error: e instanceof Error ? e.message : "unknown error",
            };
          }
          run.rows.push(row);
          setLastRun(run);
          i++;
          send("row", { index: i, total, row });
        }

        run.status = "complete";
        run.finishedAt = new Date().toISOString();
        setLastRun(run);
        send("done", {
          okCount: run.rows.filter((r) => r.ok).length,
          errCount: run.rows.filter((r) => !r.ok).length,
          finishedAt: run.finishedAt,
        });
      } catch (e) {
        run.status = "error";
        run.finishedAt = new Date().toISOString();
        setLastRun(run);
        send("error", {
          message: e instanceof Error ? e.message : "unknown error",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
