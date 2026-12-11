/** Fills in and assembles letters from the templates in content/letters/. */
import { copy } from "@/content/copy";
import { emailSubject, lettersFor, northernIrelandParagraph, type LetterTemplate, type Recipient } from "@/content/letters";
import type { Mp } from "@/lib/constituencies/types";

export const PERSONAL_PARAGRAPH_MAX = 1000;

export type SenderDetails = {
  senderName: string;
  role: string;
  businessName: string;
  businessAddress: string;
};

/** "Dear …": Parliament's address-as name where set, otherwise the display name (decision 26 November 2026). */
export function salutationName(mp: Pick<Mp, "addressAs" | "displayName">): string {
  return mp.addressAs ?? mp.displayName;
}

/** Replaces tokens; empty sender details become visible placeholders like "[your name]". */
export function fillTokens(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (!(key in values)) return match;
    const value = values[key].trim();
    return value || copy.email.placeholders[key as keyof typeof copy.email.placeholders] || match;
  });
}

export function letterTokens(options: {
  sectorSlug: string;
  constituency: string;
  mp: Pick<Mp, "addressAs" | "displayName"> | null;
  sender: SenderDetails;
}): Record<string, string> {
  return {
    mpAddressAs: options.mp ? salutationName(options.mp) : "",
    constituency: options.constituency,
    sectorNoun: lettersFor(options.sectorSlug).sectorNoun,
    ...options.sender,
  };
}

/**
 * Assembles the letter in the order set out in inputs/letters.md:
 * opening, sector paragraph, personal paragraph (if any), the ask, sign-off.
 * Paragraphs are separated by blank lines; the sign-off's name, role and address lines
 * sit on consecutive lines under "Yours sincerely,".
 *
 * Posted letters print the address at the top instead, so pass `signOffAddress: false`.
 * Businesses in Northern Ireland get an extra paragraph on the Windsor Framework after the
 * sector paragraph (`northernIreland: true`).
 */
export type LetterOptions = {
  sectorSlug: string;
  recipient: Recipient;
  tokens: Record<string, string>;
  personalParagraph?: string;
  signOffAddress?: boolean;
  northernIreland?: boolean;
};

/** One paragraph of a built letter, with a stable key ("greeting", "story", "ask-1"…). */
export type LetterPart = { key: string; text: string };

/** The letter as keyed paragraphs, so later changes can be applied to an edited copy. */
export function buildLetterParts(options: LetterOptions): LetterPart[] {
  const template: LetterTemplate = lettersFor(options.sectorSlug)[options.recipient];
  const fill = (s: string) => fillTokens(s, options.tokens);
  const personal = options.personalParagraph?.trim().slice(0, PERSONAL_PARAGRAPH_MAX);
  const [closing, ...allSignature] = template.signOff;
  const signature = options.signOffAddress === false ? allSignature.filter((line) => !line.includes("{businessAddress}")) : allSignature;
  const [greeting, ...opening] = template.opening;

  return [
    { key: "greeting", text: fill(greeting) },
    ...opening.map((p, i) => ({ key: `opening-${i}`, text: fill(p) })),
    { key: "sector", text: fill(template.sectorParagraph) },
    ...(options.northernIreland ? [{ key: "northern-ireland", text: northernIrelandParagraph }] : []),
    ...(personal ? [{ key: "story", text: personal }] : []),
    ...template.ask.map((p, i) => ({ key: `ask-${i}`, text: fill(p) })),
    { key: "closing", text: fill(closing) },
    { key: "signature", text: signature.map(fill).join("\n") },
  ];
}

export const joinLetterParts = (parts: LetterPart[]) => parts.map((p) => p.text).join("\n\n");

export function buildLetter(options: LetterOptions): string {
  return joinLetterParts(buildLetterParts(options));
}

/**
 * Carries changes into a letter the sender has edited: a new recipient, a changed story,
 * new details in the sign-off. Each paragraph that still reads exactly as we wrote it is
 * swapped for its new version; paragraphs the sender rewrote are left alone. The greeting
 * always follows the recipient. A story is added after the paragraph it follows in our
 * letter, or removed if the sender cleared the story field.
 */
export function rebaseLetter(edited: string, from: LetterPart[], to: LetterPart[]): string {
  const before = new Map(from.map((p) => [p.key, p.text]));
  const after = new Map(to.map((p) => [p.key, p.text]));
  let text = edited;

  to.forEach((part, index) => {
    const old = before.get(part.key);
    if (old === part.text) return;
    if (old && text.includes(old)) {
      text = text.replace(old, () => part.text);
    } else if (!old) {
      // New paragraph (e.g. a story added after editing): place it after the nearest
      // earlier paragraph still in the letter, or before the nearest later one.
      // Earlier paragraphs are already updated; later ones still read as they did before.
      const prev = to.slice(0, index).reverse().find((p) => text.includes(p.text));
      const nextText = to
        .slice(index + 1)
        .map((p) => before.get(p.key) ?? p.text)
        .find((t) => text.includes(t));
      if (prev) {
        const at = text.indexOf(prev.text) + prev.text.length;
        text = `${text.slice(0, at)}\n\n${part.text}${text.slice(at)}`;
      } else if (nextText) {
        const at = text.indexOf(nextText);
        text = `${text.slice(0, at)}${part.text}\n\n${text.slice(at)}`;
      } else {
        text = `${text.trimEnd()}\n\n${part.text}`;
      }
    } else if (part.key === "greeting") {
      // The sender changed the greeting; still make it fit the new recipient.
      text = text.replace(/^Dear [^\n]*$/m, () => part.text);
    }
  });

  // Paragraphs that no longer exist (e.g. the story field was cleared).
  for (const part of from) {
    if (after.has(part.key) || !text.includes(part.text)) continue;
    text = text.includes(`\n\n${part.text}`) ? text.replace(`\n\n${part.text}`, "") : text.replace(`${part.text}\n\n`, "").replace(part.text, "");
  }
  return text;
}

export function buildSubject(tokens: Record<string, string>): string {
  return fillTokens(emailSubject.default, tokens);
}
