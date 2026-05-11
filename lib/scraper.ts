import * as cheerio from "cheerio";
import type { ResultRow } from "./store";

// "Logs in" against the mock portal by submitting the login form, then submits
// the static 2FA code. Returns a session token a real portal would set as a
// cookie. Same shape as a real scrape: form POST → token → authenticated GET.
export async function login(baseUrl: string): Promise<string> {
  const loginRes = await fetch(`${baseUrl}/mock-portal/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: "demo", pass: "demo" }),
  });
  if (!loginRes.ok) throw new Error(`login failed: ${loginRes.status}`);
  const loginJson = (await loginRes.json()) as { challenge: string };

  const twofaRes = await fetch(`${baseUrl}/mock-portal/api/2fa`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ challenge: loginJson.challenge, code: "123456" }),
  });
  if (!twofaRes.ok) throw new Error(`2fa failed: ${twofaRes.status}`);
  const twofaJson = (await twofaRes.json()) as { sessionToken: string };
  return twofaJson.sessionToken;
}

export async function fetchAndParseCase(
  baseUrl: string,
  sessionToken: string,
  caseNum: number,
): Promise<ResultRow> {
  const url = `${baseUrl}/mock-portal/case/${caseNum}`;
  const res = await fetch(url, {
    headers: { cookie: `session=${sessionToken}` },
  });
  if (!res.ok) {
    return { ok: false, caseNumber: String(caseNum), error: `HTTP ${res.status}` };
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  const portalErr = $("[data-portal-error]").attr("data-portal-error");
  if (portalErr === "not-found") {
    return { ok: false, caseNumber: String(caseNum), error: "Case not found in registry" };
  }
  if (portalErr === "sealed") {
    return { ok: false, caseNumber: String(caseNum), error: "Record sealed by court order" };
  }

  const get = (sel: string) => $(sel).first().text().trim();
  const caseNumber = get('[data-field="case-number"]');
  const filedDate = get('[data-field="filed-date"]');
  const partyName = get('[data-field="party-name"]');
  const status = get('[data-field="status"]');
  const charge = get('[data-field="charge"]');

  if (!caseNumber || !partyName) {
    return {
      ok: false,
      caseNumber: String(caseNum),
      error: "Could not parse expected fields from case page",
    };
  }
  return { ok: true, caseNumber, filedDate, partyName, status, charge };
}
