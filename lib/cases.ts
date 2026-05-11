// Deterministic mock case generator. Same case number → same data, every time.
// Used by the mock portal to render record pages, AND used as the ground truth
// the scraper extracts via fetch + cheerio.

const FIRST_NAMES = [
  "Jordan", "Casey", "Riley", "Morgan", "Avery", "Quinn",
  "Reese", "Skyler", "Drew", "Hayden", "Parker", "Rowan",
];
const LAST_NAMES = [
  "Alvarez", "Bennett", "Caldwell", "Diaz", "Ellis", "Foster",
  "Goodman", "Huang", "Iverson", "Jensen", "Kapoor", "Lindgren",
];
const CHARGES = [
  "Breach of Contract",
  "Property Dispute",
  "Small Claims (under $10k)",
  "Civil Harassment Restraining Order",
  "Landlord/Tenant — Unlawful Detainer",
  "Personal Injury (motor vehicle)",
  "Eviction",
  "Tax Lien Petition",
];
const STATUSES = ["Open", "Closed", "Pending", "Continued", "Dismissed"];

function hash(n: number): number {
  // Quick deterministic hash so derived fields look varied but stable.
  let h = n * 2654435761;
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

function pick<T>(arr: T[], n: number, salt: number): T {
  return arr[hash(n + salt) % arr.length];
}

export type CaseRecord = {
  caseNumber: string;
  filedDate: string;
  partyName: string;
  status: string;
  charge: string;
};

const KNOWN_BAD = new Set([1004, 1007]); // Demonstrate row-level errors.
const SEALED = new Set([1009]);

export type CasePageOutcome =
  | { kind: "ok"; record: CaseRecord }
  | { kind: "not_found" }
  | { kind: "sealed" };

export function getCaseOutcome(num: number): CasePageOutcome {
  if (KNOWN_BAD.has(num)) return { kind: "not_found" };
  if (SEALED.has(num)) return { kind: "sealed" };
  const first = pick(FIRST_NAMES, num, 1);
  const last = pick(LAST_NAMES, num, 2);
  const charge = pick(CHARGES, num, 3);
  const status = pick(STATUSES, num, 4);
  // Filed date in 2024 — vary day by hash.
  const day = (hash(num + 7) % 28) + 1;
  const month = (hash(num + 11) % 12) + 1;
  const filedDate = `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return {
    kind: "ok",
    record: {
      caseNumber: `CV-2024-${String(num).padStart(6, "0")}`,
      filedDate,
      partyName: `${first} ${last}`,
      status,
      charge,
    },
  };
}
