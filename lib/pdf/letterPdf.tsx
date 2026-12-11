/**
 * Renders a posted letter as an A4 PDF. Server-only.
 *
 * The PDF the sender previews is the PDF that gets posted: rendering is deterministic
 * (fixed metadata, embedded fonts from lib/pdf/fonts), and the submit route checks the
 * hash of the re-rendered PDF against the one the sender previewed.
 *
 * Typeface: Source Serif 4 (Adobe, SIL Open Font License; see fonts/OFL-LICENSE.md).
 */
import { createHash } from "node:crypto";
import path from "node:path";
import { Fragment } from "react";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { letterFooter } from "@/content/postedLetter";
import { LAYOUT, MAX_LETTER_CHARACTERS, MM } from "./layout";
import { addressLines, emailLines, formatLetterDate } from "./letterFormat";

const FONT = "Source Serif";
const fontFile = (name: string) => path.join(process.cwd(), "lib/pdf/fonts", name);
Font.register({
  family: FONT,
  fonts: [
    { src: fontFile("SourceSerif4-Regular.ttf"), fontWeight: 400 },
    { src: fontFile("SourceSerif4-Semibold.ttf"), fontWeight: 600 },
  ],
});
// Letters are never hyphenated across lines.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    paddingTop: LAYOUT.topClearMm * MM,
    paddingLeft: LAYOUT.leftMarginMm * MM,
    paddingRight: LAYOUT.rightMarginMm * MM,
    paddingBottom: LAYOUT.bottomMarginMm * MM,
    fontFamily: FONT,
    fontSize: LAYOUT.fontSizePt,
    lineHeight: LAYOUT.lineHeight,
    color: "#000000",
  },
  paragraph: { marginBottom: LAYOUT.paragraphGapPt },
  header: {
    position: "absolute",
    top: LAYOUT.header.topMm * MM,
    right: LAYOUT.rightMarginMm * MM,
    width: LAYOUT.header.widthMm * MM,
    textAlign: "right",
  },
  // A simple letterhead: the business name, its address, a thin rule, then the date.
  businessName: { fontWeight: 600, fontSize: LAYOUT.header.businessNamePt, marginBottom: 1.2 * MM },
  rule: { borderTopWidth: LAYOUT.header.rulePt, borderTopColor: "#000000", marginTop: 3 * MM, marginBottom: 3 * MM },
  subject: { fontWeight: 600, marginBottom: LAYOUT.paragraphGapPt },
  footer: {
    position: "absolute",
    bottom: 9 * MM,
    left: LAYOUT.leftMarginMm * MM,
    right: LAYOUT.rightMarginMm * MM,
    fontSize: 8,
    color: "#555555",
  },
});

/**
 * What a posted letter prints around the sender's text: the letterhead top right (business,
 * address, email if they chose, date), and an optional bold subject line under "Dear …".
 */
export type LetterHeader = { businessName: string; businessAddress: string; email?: string; date: Date; subject?: string };

export { addressLines, emailLines, formatLetterDate } from "./letterFormat";

function LetterDocument({ text, header }: { text: string; header?: LetterHeader }) {
  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <Document
      title="Letter"
      author="Best for Britain"
      creator="Common Sense Deal"
      producer="Common Sense Deal"
      creationDate={LAYOUT.fixedDate}
      modificationDate={LAYOUT.fixedDate}
    >
      <Page size={LAYOUT.pageSize} style={styles.page}>
        {header && (
          <View style={styles.header} fixed>
            {header.businessName.trim() && <Text style={styles.businessName}>{header.businessName.trim()}</Text>}
            <Text>{[...addressLines(header.businessAddress), ...(header.email ? emailLines(header.email) : [])].join("\n")}</Text>
            <View style={styles.rule} />
            <Text>{formatLetterDate(header.date)}</Text>
          </View>
        )}
        <View>
          {paragraphs.map((p, i) => (
            <Fragment key={i}>
              {/* The subject goes after the salutation, or first if there isn't one. */}
              {header?.subject && i === 0 && !/^dear\b/i.test(p) && <Text style={styles.subject}>{header.subject}</Text>}
              <Text style={styles.paragraph}>{p}</Text>
              {header?.subject && i === 0 && /^dear\b/i.test(p) && <Text style={styles.subject}>{header.subject}</Text>}
            </Fragment>
          ))}
        </View>
        {letterFooter.enabled && (
          <Text style={styles.footer} fixed>
            {letterFooter.text}
          </Text>
        )}
      </Page>
    </Document>
  );
}

/** Counts page objects in a PDF (not the /Pages tree node). */
export function countPdfPages(pdf: Uint8Array): number {
  const text = Buffer.from(pdf).toString("latin1");
  return (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
}

export type RenderedLetter =
  | { ok: true; pdf: Uint8Array; sha256: string; pages: 1 }
  | { ok: false; reason: "too-long" | "empty"; pages?: number };

export async function renderLetterPdf(text: string, header?: LetterHeader): Promise<RenderedLetter> {
  if (!text.trim()) return { ok: false, reason: "empty" };
  if (text.length > MAX_LETTER_CHARACTERS) return { ok: false, reason: "too-long" };
  const pdf = new Uint8Array(await renderToBuffer(<LetterDocument text={text} header={header} />));
  const pages = countPdfPages(pdf);
  if (pages !== 1) return { ok: false, reason: "too-long", pages };
  return { ok: true, pdf, sha256: createHash("sha256").update(pdf).digest("hex"), pages: 1 };
}
