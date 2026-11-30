/**
 * A4 letter layout for Stannp.
 *
 * Stannp prints the recipient's address itself (clearzone=true) in the envelope-window
 * area at the top left. Stannp's measurements aren't published as text (the A4 guide is
 * a download), so the numbers below come from measuring Stannp's own test-mode proofs
 * on 30 November 2026 (phase4/stannp-proofs/):
 *
 *   - Stannp's address block: about 28–80mm from the left, 49–80mm from the top
 *     (reference line, name, address lines, then a postal barcode ending at 79.4mm).
 *   - Our content isn't moved or scaled: text on Stannp's proof sits exactly where it
 *     sits on our PDF.
 *
 * So the top left (to 88mm down) is left blank for Stannp, our sender block and date
 * sit top right, beside the window, and the letter starts below the window.
 * Re-run `npm run stannp:proof` after any change here and check nothing is covered.
 */
export const MM = 72 / 25.4; // PDF points per millimetre

export const LAYOUT = {
  pageSize: "A4" as const,
  /** Where the letter text starts: below Stannp's address block and barcode (ends ~80mm). */
  topClearMm: 88,
  /** Lines the letter up with the left edge of the address Stannp prints (28.1mm). */
  leftMarginMm: 28,
  rightMarginMm: 23,
  bottomMarginMm: 16,
  /** Sender block and date, top right, clear of Stannp's address block (which ends ~80mm across). */
  header: { topMm: 20, widthMm: 72, businessNamePt: 13.5, rulePt: 0.6 },
  fontSizePt: 10.5,
  lineHeight: 1.32,
  paragraphGapPt: 6.5,
  /** Fixed metadata date, so the same letter always produces byte-identical PDFs. */
  fixedDate: new Date("2026-01-01T00:00:00Z"),
};

/** Letter text longer than this is refused before rendering. One page holds roughly 3,500. */
export const MAX_LETTER_CHARACTERS = 3800;

/** The longest sender address printed line by line; longer ones are joined with commas. */
export const MAX_ADDRESS_LINES = 6;
