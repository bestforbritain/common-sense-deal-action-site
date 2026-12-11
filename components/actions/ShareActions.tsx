"use client";

import { useState, useSyncExternalStore } from "react";
import { shareCopy as text } from "@/content/share";
import styles from "./actions.module.css";

const subscribe = () => () => {};

/** Sharing buttons for the thank-you screen. Plain links: no third-party scripts. */
export function ShareActions() {
  // The site's home page, wherever it's running (vercel.app now, the custom domain later).
  const url = useSyncExternalStore(subscribe, () => `${window.location.origin}/`, () => "");
  const [status, setStatus] = useState("");
  const message = `${text.message} ${url}`;
  const enc = encodeURIComponent;

  const links = [
    { label: text.whatsapp, href: `https://wa.me/?text=${enc(message)}` },
    { label: text.email, href: `mailto:?subject=${enc(text.emailSubject)}&body=${enc(message)}` },
    { label: text.x, href: `https://x.com/intent/post?text=${enc(text.message)}&url=${enc(url)}` },
    { label: text.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { label: text.linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(text.copied);
    } catch {
      setStatus(`${text.copyFailed} ${url}`);
    }
  }

  return (
    <section className={styles.share} aria-labelledby="share-heading">
      <h4 id="share-heading" className={styles.stepHeading}>
        {text.heading}
      </h4>
      <p>{text.intro}</p>
      <ul className={styles.shareList}>
        {links.map((link) => (
          <li key={link.label}>
            <a className={styles.shareButton} href={link.href} target={link.href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">
              {link.label}
            </a>
          </li>
        ))}
        <li>
          <button type="button" className={styles.shareButton} onClick={() => void copyLink()}>
            {text.copy}
          </button>
        </li>
      </ul>
      <p role="status" className={styles.shareStatus}>
        {status}
      </p>
    </section>
  );
}
