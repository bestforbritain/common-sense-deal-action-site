import { Fragment } from "react";
import { addressLines, emailLines, formatLetterDate } from "@/lib/pdf/letterFormat";
import styles from "./actions.module.css";

/**
 * The posted letter as plain text on the page, laid out like the printed page: the
 * recipient's address where Stannp prints it, the letterhead and date on the right, the
 * subject line under "Dear …". Easier to read on a phone than an embedded PDF, which many
 * phone browsers won't show at all (feedback, 11 December 2026). Mirrors lib/pdf/letterPdf.tsx.
 */
export function LetterPreview({
  recipientLines,
  businessName,
  businessAddress,
  email,
  date,
  subject,
  text,
}: {
  recipientLines: string[];
  businessName: string;
  businessAddress: string;
  email?: string;
  date: Date;
  subject?: string;
  text: string;
}) {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const greetingFirst = /^dear\b/i.test(paragraphs[0] ?? "");

  return (
    <div className={styles.letterPaper}>
      <div className={styles.letterTop}>
        <address className={styles.letterRecipient}>
          {recipientLines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </address>
        <div className={styles.letterhead}>
          <strong>{businessName.trim()}</strong>
          {[...addressLines(businessAddress), ...(email ? emailLines(email) : [])].map((line, i) => (
            <span key={i}>{line}</span>
          ))}
          <hr />
          <span>{formatLetterDate(date)}</span>
        </div>
      </div>
      <div className={styles.letterBody}>
        {subject && !greetingFirst && <p className={styles.letterSubject}>{subject}</p>}
        {paragraphs.map((p, i) => (
          <Fragment key={i}>
            <p>{p}</p>
            {subject && greetingFirst && i === 0 && <p className={styles.letterSubject}>{subject}</p>}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
