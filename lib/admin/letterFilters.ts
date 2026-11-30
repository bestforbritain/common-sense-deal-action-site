/**
 * Region and party filters for the admin letters list.
 *
 * - Region: from data/pcon-2024-regions.json (ONS; rebuild with `npm run regions`).
 *   England's nine regions, then Scotland, Wales and Northern Ireland.
 * - Party: the constituency's current MP's party, so a letter moves if its seat changes
 *   hands. Labour (Co-op) MPs count as Labour. Letters to the Minister are filtered by
 *   the sender's constituency.
 */
import regionData from "@/data/pcon-2024-regions.json";
import type { Constituency } from "@/lib/constituencies/types";

const regionByCode = regionData as Record<string, string>;

export const REGIONS = [
  "North East",
  "North West",
  "Yorkshire and The Humber",
  "East Midlands",
  "West Midlands",
  "East of England",
  "London",
  "South East",
  "South West",
  "Scotland",
  "Wales",
  "Northern Ireland",
] as const;

export const regionFor = (onsCode: string): string | undefined => regionByCode[onsCode];

export const partyGroup = (party: string) => (party === "Labour (Co-op)" ? "Labour" : party);

export const partyFor = (c: Pick<Constituency, "mp">) => (c.mp ? partyGroup(c.mp.party) : "Vacant seat");

/** Parties with at least one seat, largest first. */
export function partyOptions(constituencies: Pick<Constituency, "mp">[]): string[] {
  const seats = new Map<string, number>();
  for (const c of constituencies) seats.set(partyFor(c), (seats.get(partyFor(c)) ?? 0) + 1);
  return [...seats.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([party]) => party);
}

/**
 * The constituency codes matching the chosen region and party, or undefined when
 * neither is chosen (no filtering).
 */
export function matchingOnsCodes(
  constituencies: Pick<Constituency, "onsCode" | "mp">[],
  { region, party }: { region?: string; party?: string },
): string[] | undefined {
  if (!region && !party) return undefined;
  return constituencies
    .filter((c) => (!region || regionFor(c.onsCode) === region) && (!party || partyFor(c) === party))
    .map((c) => c.onsCode);
}
