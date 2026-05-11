# CaseScraper Demo

## Live demo

https://upwork-demo-7-ai-automation-for-data-entry-9nrlax2rc.vercel.app


A self-contained Next.js prototype that demonstrates a cloud workflow which:

1. Logs into a public-records portal (username + password)
2. Handles a 2FA step (static demo code)
3. Iterates a sequential range of case numbers
4. Parses fields (Case #, Filed Date, Party Name, Status, Charge) out of each record page
5. Surfaces results live with a progress bar, a sortable table, and a CSV export

The "portal" lives inside this same app under `/mock-portal/*` so the demo is
end-to-end runnable on Vercel without real credentials. In a paid engagement,
the scraper layer (`lib/scraper.ts`) is the only place that needs to swap
target URL, credential source, and 2FA delivery — the rest of the dashboard
stays unchanged.

## What it demonstrates

- **Authenticated portal scraping**: form POST → cookie/token → authenticated GET
- **Per-row resilience**: when an individual case is missing or sealed, the row is recorded with an error reason instead of crashing the run (try case range `1001–1010` — 1004 and 1007 fail intentionally)
- **Live progress UI** over Server-Sent Events
- **Tabular output + CSV export** matching the dashboard exactly
- **Run persistence** so the client can refresh and still see the last results

## Routes

- `/` — Dashboard (range input, Run, progress, results, CSV export)
- `/mock-portal/login`, `/mock-portal/2fa` — fake login flow (`demo` / `demo`, code `123456`)
- `/mock-portal/case/[id]` — record page the scraper parses
- `POST /api/scrape` — kicks off a run; streams progress via SSE
- `GET /api/results` — most recent run as JSON
- `GET /api/results.csv` — CSV download for the most recent run

## Run locally

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

## Build

```bash
pnpm build
pnpm start
```

## Deploy

This is a standard Next.js App Router project — `vercel deploy` works with no
configuration. Live URL: _(set after first deploy)_.

## Out of scope for the demo

- Real portal credentials / real target site (will be wired in during engagement)
- Real SMS or email 2FA (Twilio, IMAP polling)
- Google Sheets API write-back (CSV proves the data shape)
- Auth, multi-user, scheduling, captcha handling
