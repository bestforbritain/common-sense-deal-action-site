/**
 * Keeps letter statuses up to date by asking Stannp, because our Stannp account has no
 * webhooks. Run hourly by /api/cron/stannp-status.
 *
 * - Checks letters that are "sent" or "dispatched" with a real Stannp id. Test-mode
 *   letters have id 0 and are skipped, as Stannp has nothing to report for them.
 * - Stops checking a letter once Stannp says it was delivered, returned or cancelled.
 * - Status changes go through applyStannpStatus(), the same rules as the webhook.
 */
import { getLetterStatus } from "@/lib/stannp";
import type { PostedStore } from "./store";
import type { Letter } from "./types";
import { applyStannpStatus, normaliseStannpStatus } from "./webhooks";

const FINAL = new Set(["delivered", "returned", "cancelled"]);

export type PollOutcome = { checked: number; updated: number; failed: number };

export async function pollStannpStatuses(
  store: PostedStore,
  deps: { getStatus?: (stannpId: number) => Promise<string>; limit?: number } = {},
): Promise<PollOutcome> {
  const getStatus = deps.getStatus ?? ((id: number) => getLetterStatus(id));
  const limit = deps.limit ?? 200;
  const candidates: Letter[] = [
    ...(await store.listLetters({ status: "sent" }, limit)),
    ...(await store.listLetters({ status: "dispatched" }, limit)),
  ].filter((l) => l.stannpId && !FINAL.has(l.stannpStatus ?? ""));

  const outcome: PollOutcome = { checked: 0, updated: 0, failed: 0 };
  for (const letter of candidates.slice(0, limit)) {
    outcome.checked++;
    try {
      const status = normaliseStannpStatus(await getStatus(letter.stannpId!));
      if (status && status !== letter.stannpStatus && (await applyStannpStatus(store, letter, status))) outcome.updated++;
    } catch (error) {
      outcome.failed++;
      console.error(error instanceof Error ? error.message : String(error));
    }
  }
  return outcome;
}
