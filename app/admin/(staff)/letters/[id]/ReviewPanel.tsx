"use client";

import { useActionState, useState, useTransition } from "react";
import type { SpellingIssue } from "@/lib/admin/spelling";
import { checkSpellingAction, reviewAction } from "../../../actions";
import formStyles from "@/components/form.module.css";
import styles from "../../../admin.module.css";

/** Replaces every whole-word occurrence (mirrors replaceWord in lib/admin/spelling.ts). */
function replaceAll(text: string, word: string, replacement: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<![\\p{L}’'-])${escaped}(?![\\p{L}’'-])`, "gu"), replacement);
}

/**
 * One-by-one review: spelling suggestions, edit the text, then approve or reject and
 * move straight on to the next letter awaiting approval.
 */
export function ReviewPanel({ id, text: initialText, issues: initialIssues, waiting }: { id: string; text: string; issues: SpellingIssue[]; waiting: number }) {
  const [text, setText] = useState(initialText);
  const [issues, setIssues] = useState(initialIssues);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [checking, startCheck] = useTransition();
  const [message, formAction, pending] = useActionState(reviewAction, null);
  const changed = text !== initialText;
  const shown = issues.filter((i) => !ignored.includes(i.word));

  const fix = (word: string, replacement: string) => {
    setText((t) => replaceAll(t, word, replacement));
    setIssues((list) => list.filter((i) => i.word !== word));
  };
  const recheck = () => startCheck(async () => setIssues(await checkSpellingAction(id, text)));

  return (
    <form action={formAction} className={styles.review}>
      <input type="hidden" name="id" value={id} />
      <h2>Review this letter</h2>
      <p className={styles.meta}>{waiting === 1 ? "This is the only letter waiting." : `${waiting} letters waiting, including this one.`}</p>

      <section aria-labelledby="spelling-heading">
        <h3 id="spelling-heading">Spelling</h3>
        {shown.length === 0 ? (
          <p>No spelling problems found{ignored.length ? " (some ignored)" : ""}.</p>
        ) : (
          <ul className={styles.spelling}>
            {shown.map((issue) => (
              <li key={issue.word}>
                <strong className={styles.misspelt}>{issue.word}</strong>
                {issue.count > 1 && <span className={styles.meta}> ×{issue.count}</span>}{" "}
                {issue.suggestions.map((s) => (
                  <button key={s} type="button" className={styles.suggestion} onClick={() => fix(issue.word, s)}>
                    {s}
                  </button>
                ))}
                <button type="button" className={formStyles.linkButton} onClick={() => setIgnored((w) => [...w, issue.word])}>
                  Ignore
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className={formStyles.linkButton} onClick={recheck} disabled={checking}>
          {checking ? "Checking…" : "Check spelling again"}
        </button>
        <p className={styles.meta}>Names and places in the middle of a sentence aren’t checked.</p>
      </section>

      <label className={formStyles.label} htmlFor="review-text">
        Letter text
      </label>
      <textarea id="review-text" name="text" className={`${formStyles.textarea} ${styles.reviewText}`} rows={24} value={text} onChange={(e) => setText(e.target.value)} />
      <p className={styles.meta}>
        Keep corrections to spelling and obvious typos: the sender agreed to their letter as they wrote it. Every change is saved in the audit log, with the original.
      </p>

      {message && (
        <p role="status" className={message.startsWith("Corrections saved") || message === "No changes to save." ? undefined : formStyles.error}>
          {message}
        </p>
      )}

      <div className={styles.reviewButtons}>
        <button type="submit" name="intent" value="approve" className={formStyles.button} disabled={pending}>
          {changed ? "Save, approve and next" : "Approve and next"}
        </button>
        <button type="submit" name="intent" value="save" className={formStyles.secondaryButton} disabled={pending || !changed}>
          Save corrections
        </button>
      </div>

      <div className={styles.reviewReject}>
        <label className={formStyles.label} htmlFor="reason">
          Reason for rejecting (internal only)
        </label>
        <input id="reason" name="reason" className={formStyles.input} />
        <button type="submit" name="intent" value="reject" className={formStyles.secondaryButton} disabled={pending}>
          Reject and next
        </button>
      </div>
    </form>
  );
}
