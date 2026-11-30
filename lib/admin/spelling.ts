/**
 * Spelling check for the admin letter review, in British English (Hunspell en-GB
 * dictionary from the dictionary-en-gb package, checked with nspell). Server-only.
 *
 * Names and places would swamp the list, so these are skipped:
 *   - capitalised words in the middle of a sentence (probably a name or place);
 *   - words in ALL CAPITALS (acronyms) and anything with a digit;
 *   - words from the sender's details, constituency and recipient;
 *   - campaign words the dictionary doesn't know (EXTRA_WORDS).
 * A capitalised word at the start of a sentence is still checked.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import nspell from "nspell";

/** Words the dictionary lacks but our letters use. */
const EXTRA_WORDS = ["rejoin", "rejoining", "rejoined", "Brexit", "hauliers", "cabotage", "uneconomic", "passporting", "sign-offs"];

let checker: ReturnType<typeof nspell> | null = null;
function getChecker() {
  if (!checker) {
    const dir = path.join(process.cwd(), "node_modules/dictionary-en-gb");
    checker = nspell({ aff: readFileSync(path.join(dir, "index.aff")), dic: readFileSync(path.join(dir, "index.dic")) });
    for (const word of EXTRA_WORDS) checker.add(word);
  }
  return checker;
}

export type SpellingIssue = { word: string; suggestions: string[]; count: number };

const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ’']+(?:-[A-Za-zÀ-ÖØ-öø-ÿ’']+)*/g;

/** Possible misspellings in `text`, in order of first appearance, with up to 4 suggestions each. */
export function findSpellingIssues(text: string, knownWords: string[] = []): SpellingIssue[] {
  const spell = getChecker();
  const known = new Set(knownWords.flatMap((w) => w.toLowerCase().split(/[^a-zà-öø-ÿ’']+/i)).filter(Boolean));
  const issues = new Map<string, SpellingIssue>();

  for (const match of text.matchAll(WORD)) {
    const raw = match[0].replace(/[’']+$/, "").replace(/^[’']+/, "");
    if (raw.length < 2) continue;
    if (/\d$/.test(text.slice(0, match.index))) continue; // "92bn", "3rd"
    const before = text.slice(0, match.index).trimEnd();
    const sentenceStart = before === "" || /[.!?:\n]$/.test(before);
    if (/^[A-Z]/.test(raw) && !sentenceStart) continue; // probably a name or place
    if (raw === raw.toUpperCase()) continue; // acronym
    if (known.has(raw.toLowerCase())) continue;
    const word = raw.replace(/’/g, "'");
    const ok = (w: string) => spell.correct(w) || spell.correct(w.toLowerCase());
    if (ok(word) || word.split("-").every(ok)) continue;

    const existing = issues.get(raw);
    if (existing) existing.count++;
    else issues.set(raw, { word: raw, suggestions: spell.suggest(word).slice(0, 4).map((s) => s.replace(/'/g, "’")), count: 1 });
  }
  return [...issues.values()];
}

/** Replaces every whole-word occurrence of `word` with `replacement`. */
export function replaceWord(text: string, word: string, replacement: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<![\\p{L}’'-])${escaped}(?![\\p{L}’'-])`, "gu"), replacement);
}
