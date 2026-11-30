import Link from "next/link";
import { notFound } from "next/navigation";
import { findSector } from "@/content/sectors";
import { requireAdmin } from "@/lib/admin/auth";
import { findSpellingIssues } from "@/lib/admin/spelling";
import { flagLabels, type Flag } from "@/lib/moderation";
import { getPostedStore } from "@/lib/posted/store";
import { requeueAction } from "../../../actions";
import { ReviewPanel } from "./ReviewPanel";
import formStyles from "@/components/form.module.css";
import styles from "../../../admin.module.css";

export const instant = false;

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "–");

const reviewedMessages: Record<string, string> = {
  approve: "Approved. Here’s the next letter waiting.",
  reject: "Rejected. Here’s the next letter waiting.",
};

export default async function LetterPage({ params, searchParams }: PageProps<"/admin/letters/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const reviewed = (await searchParams).reviewed;
  const store = getPostedStore();
  const letter = await store.getLetter(id);
  if (!letter) notFound();
  const a = letter.recipientAddress;
  const reviewing = letter.status === "awaiting_approval" && !letter.anonymisedAt;
  const waiting = reviewing ? (await store.listLetters({ status: "awaiting_approval" }, 500)).length : 0;
  const issues = reviewing
    ? findSpellingIssues(letter.letterText, [letter.senderName, letter.senderRole, letter.businessName, letter.businessAddress, letter.constituencyName, letter.recipientName])
    : [];

  return (
    <>
      <p>
        <Link href="/admin">Back to letters</Link>
      </p>
      {typeof reviewed === "string" && reviewedMessages[reviewed] && <p role="status" className={styles.notice}>{reviewedMessages[reviewed]}</p>}
      <h1>Letter to {letter.recipientName}</h1>

      <div className={styles.detail}>
        <div>
          <dl className={styles.dl}>
            <dt>Status</dt>
            <dd>
              <span className={styles.status}>{letter.status.replace(/_/g, " ")}</span>
            </dd>
            {letter.flags.length > 0 && (
              <>
                <dt>Flags</dt>
                <dd className={styles.flag}>{letter.flags.map((f) => flagLabels[f as Flag] ?? f).join(", ")}</dd>
              </>
            )}
            {letter.anonymisedAt && (
              <>
                <dt>Personal data</dt>
                <dd>Removed {when(letter.anonymisedAt)} under the retention policy</dd>
              </>
            )}
            <dt>Posted to</dt>
            <dd>{[a.firstname, a.lastname].filter(Boolean).join(" ") + "\n" + [a.company, a.address1, a.address2, a.city, a.postcode].filter(Boolean).join("\n")}</dd>
            <dt>From</dt>
            <dd>{`${letter.senderName}\n${letter.senderRole}, ${letter.businessName}\n${letter.businessAddress}`}</dd>
            <dt>Email</dt>
            <dd>{letter.email}</dd>
            <dt>Sector</dt>
            <dd>{findSector(letter.sector)?.name ?? letter.sector}</dd>
            <dt>Constituency</dt>
            <dd>{letter.constituencyName}</dd>
            {letter.printEmail && (
              <>
                <dt>Email on letter</dt>
                <dd>Yes, printed in the letterhead</dd>
              </>
            )}
            {letter.editedAt && (
              <>
                <dt>Corrected</dt>
                <dd>{`${when(letter.editedAt)} by ${letter.editedBy} (original in the audit log)`}</dd>
              </>
            )}
            <dt>Received</dt>
            <dd>{when(letter.createdAt)}</dd>
            <dt>Confirmed</dt>
            <dd>{when(letter.confirmedAt)}</dd>
            {letter.approvedAt && (
              <>
                <dt>Approved</dt>
                <dd>{`${when(letter.approvedAt)} by ${letter.approvedBy}`}</dd>
              </>
            )}
            {letter.rejectedAt && (
              <>
                <dt>Rejected</dt>
                <dd>{`${when(letter.rejectedAt)} by ${letter.rejectedBy}${letter.rejectionReason ? `: ${letter.rejectionReason}` : ""}`}</dd>
              </>
            )}
            {letter.sentAt && (
              <>
                <dt>Sent to Stannp</dt>
                <dd>
                  {when(letter.sentAt)}
                  {letter.stannpTest ? " (test mode: not posted)" : ""}
                  {letter.stannpCostPence !== null ? `, £${(letter.stannpCostPence / 100).toFixed(2)}` : ""}
                  {letter.stannpPdfUrl && (
                    <>
                      {" · "}
                      <a href={letter.stannpPdfUrl}>Stannp’s proof PDF</a>
                    </>
                  )}
                </dd>
              </>
            )}
            {letter.failureReason && (
              <>
                <dt>Failure</dt>
                <dd className={styles.flag}>{letter.failureReason}</dd>
              </>
            )}
          </dl>

          {reviewing && <ReviewPanel key={letter.id} id={letter.id} text={letter.letterText} issues={issues} waiting={waiting} />}
          {letter.status === "failed" && (
            <form action={requeueAction} className={styles.actions}>
              <input type="hidden" name="id" value={letter.id} />
              <button type="submit" className={formStyles.secondaryButton}>
                Try posting again
              </button>
            </form>
          )}
        </div>

        {!letter.anonymisedAt && (
        <div>
          <h2>The PDF that is posted</h2>
          <iframe className={styles.pdf} src={`/admin/letters/${letter.id}/pdf?v=${letter.pdfSha256.slice(0, 12)}`} title={`PDF of the letter from ${letter.senderName}`} />
          <p>
            <a href={`/admin/letters/${letter.id}/pdf`}>Open the PDF</a>
          </p>
        </div>
        )}
      </div>
    </>
  );
}
