/**
 * Formatting shared by the posted-letter PDF (letterPdf.tsx, server) and the plain
 * on-screen preview (components/actions/LetterPreview.tsx, browser), so both show the
 * letter the same way.
 */
import { MAX_ADDRESS_LINES } from "./layout";

/** "30 November 2026", in UK time. */
export const formatLetterDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }).format(date);

/**
 * The address as lines: split on line breaks, or on commas if it was typed on one line.
 * A very long address has its last lines joined with commas so it fits beside the window.
 */
export function addressLines(address: string): string[] {
  const lines = address
    .split(address.includes("\n") ? /\r?\n/ : /,/)
    .map((l) => l.trim().replace(/,$/, ""))
    .filter(Boolean);
  if (lines.length <= MAX_ADDRESS_LINES) return lines;
  return [...lines.slice(0, MAX_ADDRESS_LINES - 1), lines.slice(MAX_ADDRESS_LINES - 1).join(", ")];
}

/**
 * An email address can't wrap at spaces, so a long one is split before the "@" to stay
 * inside the letterhead. 36 characters is about the width of the block.
 */
export function emailLines(email: string): string[] {
  const at = email.lastIndexOf("@");
  return email.length > 36 && at > 0 ? [email.slice(0, at), email.slice(at)] : [email];
}

