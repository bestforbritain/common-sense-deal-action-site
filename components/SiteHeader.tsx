import Link from "next/link";
import { copy } from "@/content/copy";
import styles from "./SiteHeader.module.css";

const text = copy.header;

/** The left half of the Union Jack, as on the campaign's logo. */
function FlagFragment() {
  return (
    <svg className={styles.flag} viewBox="0 0 33 30" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="uj-diagonals">
          <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
        </clipPath>
      </defs>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uj-diagonals)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

export function SiteHeader() {
  const [taglineStart, taglineEnd] = text.tagline.split("{bold}");
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logoLink} aria-label={text.logoAlt}>
          <FlagFragment />
          <span className={styles.words} aria-hidden="true">
            <span className={styles.name}>
              {text.logoBefore} <span className={styles.block}>{text.logoBlock}</span> <span className={styles.nowrap}>{text.logoAfter}</span>
            </span>
            <span className={styles.tagline}>
              {taglineStart}
              <strong>{text.taglineBold}</strong>
              {taglineEnd}
            </span>
          </span>
        </Link>
      </div>
    </header>
  );
}
