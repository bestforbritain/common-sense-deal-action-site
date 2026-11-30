/**
 * Data retention for posted letters.
 *
 * After this many days, a letter's personal data is removed (name, role, business name
 * and address, email, letter text and the PDF), keeping only sector, constituency,
 * recipient, status and dates for counts. Only letters in a final state are touched.
 *
 * null means kept indefinitely: the job runs but deletes nothing. Decision (Joshua,
 * 30 November 2026): keep letters indefinitely. Best for Britain's privacy notice
 * (https://bestforbritain.org/privacy_policy/) covers this data.
 *
 * Marketing opt-ins are not covered: they're kept until the person unsubscribes, under
 * Best for Britain's normal supporter data policy.
 */
export const LETTER_RETENTION_DAYS: number | null = null;
