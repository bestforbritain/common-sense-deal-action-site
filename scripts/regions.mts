/**
 * Writes data/pcon-2024-regions.json: each 2024 constituency's region, for the admin
 * region filter. England is split into its nine ONS regions; Scotland, Wales and
 * Northern Ireland are one region each.
 *
 * ONS doesn't publish a constituency-to-region lookup, so this chains two that it does:
 * ward → constituency → council (WD24_PCON24_LAD24_UTLA24_UK_LU) and council → region
 * (LAD24_RGN24_EN_LU). 2024 constituencies don't cross regional boundaries; the script
 * fails if any constituency maps to more than one region, or if any is missing.
 *
 * Run with: npm run regions
 */
import { writeFile } from "node:fs/promises";
import ons from "../data/ons-pcon-2024.json";

const BASE = "https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services";

async function fetchAll(service: string, fields: string): Promise<Record<string, string>[]> {
  const rows: Record<string, string>[] = [];
  for (let offset = 0; ; ) {
    const url = `${BASE}/${service}/FeatureServer/0/query?where=1%3D1&outFields=${fields}&returnGeometry=false&resultOffset=${offset}&resultRecordCount=2000&f=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${service}: HTTP ${res.status}`);
    const body = (await res.json()) as { features?: { attributes: Record<string, string> }[]; exceededTransferLimit?: boolean };
    if (!body.features) throw new Error(`${service}: unexpected response`);
    rows.push(...body.features.map((f) => f.attributes));
    offset += body.features.length;
    if (!body.exceededTransferLimit || body.features.length === 0) return rows;
  }
}

const NATIONS: Record<string, string> = { S: "Scotland", W: "Wales", N: "Northern Ireland" };

const wards = await fetchAll("WD24_PCON24_LAD24_UTLA24_UK_LU", "PCON24CD,LAD24CD");
const ladRegions = new Map((await fetchAll("LAD24_RGN24_EN_LU", "LAD24CD,RGN24NM")).map((r) => [r.LAD24CD, r.RGN24NM]));

const regions = new Map<string, Set<string>>();
for (const { PCON24CD, LAD24CD } of wards) {
  const region = NATIONS[PCON24CD[0]] ?? ladRegions.get(LAD24CD);
  if (!region) throw new Error(`No region for council ${LAD24CD} (constituency ${PCON24CD})`);
  if (!regions.has(PCON24CD)) regions.set(PCON24CD, new Set());
  regions.get(PCON24CD)!.add(region);
}

const out: Record<string, string> = {};
for (const { code, name } of ons) {
  const found = regions.get(code);
  if (!found) throw new Error(`${name} (${code}) is missing from the ONS lookup`);
  if (found.size > 1) throw new Error(`${name} (${code}) spans several regions: ${[...found].join(", ")}`);
  out[code] = [...found][0];
}

await writeFile(new URL("../data/pcon-2024-regions.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
const counts = Object.values(out).reduce<Record<string, number>>((acc, r) => ({ ...acc, [r]: (acc[r] ?? 0) + 1 }), {});
console.log(`Wrote ${Object.keys(out).length} constituencies.`, counts);
