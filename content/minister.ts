/**
 * The Minister who receives posted letters. A reshuffle is a change to this file only.
 *
 * Source: GOV.UK (appointed 20 July 2026) and the October 2026 List of Ministerial
 * Responsibilities. Address: the FCDO's London office (Joshua's decision, 30 November 2026).
 */
export const minister = {
  /** As printed in the address window. */
  name: "The Rt Hon Hamish Falconer MP",
  role: "Minister of State (Minister for Intergovernmental Relations and European Relations)",
  /** Short label for the recipient choice. */
  shortLabel: "The Minister for European Relations",
  organisation: "Foreign, Commonwealth & Development Office",
  address: {
    line1: "King Charles Street",
    city: "London",
    postcode: "SW1A 2AH",
  },
} as const;
