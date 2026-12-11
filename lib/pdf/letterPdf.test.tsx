import { describe, expect, it } from "vitest";
import { buildLetter, letterTokens } from "@/lib/letters";
import { addressLines, emailLines, formatLetterDate, renderLetterPdf } from "./letterPdf";

const sender = { senderName: "Sam Taylor", role: "Owner", businessName: "Taylor's Bakery", businessAddress: "1 High Street\nManchester\nM1 1AE" };
const letter = (personal = "") =>
  buildLetter({
    sectorSlug: "food-and-drink",
    recipient: "minister",
    tokens: letterTokens({ sectorSlug: "food-and-drink", constituency: "Manchester Central", mp: null, sender }),
    personalParagraph: personal,
  });

describe("renderLetterPdf", () => {
  it("renders a full letter with a 1,000-character personal paragraph on one A4 page", async () => {
    const result = await renderLetterPdf(letter("We export cheese to France. ".repeat(36).slice(0, 1000)));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.pages).toBe(1);
      expect(Buffer.from(result.pdf.slice(0, 5)).toString()).toBe("%PDF-");
    }
  });

  it("is deterministic: the same letter gives the same bytes", async () => {
    const [a, b] = await Promise.all([renderLetterPdf(letter()), renderLetterPdf(letter())]);
    expect(a.ok && b.ok && a.sha256 === b.sha256).toBe(true);
  });

  it("gives a different hash when the wording changes", async () => {
    const a = await renderLetterPdf(letter());
    const b = await renderLetterPdf(letter().replace("Dear Minister", "Dear Minister Falconer"));
    expect(a.ok && b.ok && a.sha256 !== b.sha256).toBe(true);
  });

  it("refuses a letter that runs onto a second page", async () => {
    const long = Array.from({ length: 60 }, (_, i) => `Short paragraph number ${i}.`).join("\n\n");
    expect(await renderLetterPdf(long)).toMatchObject({ ok: false, reason: "too-long" });
  });

  it("refuses an empty letter", async () => {
    expect(await renderLetterPdf("  \n ")).toEqual({ ok: false, reason: "empty" });
  });
});

describe("posted letter header", () => {
  it("fits the longest letter (NI paragraph, address at the top, long personal paragraph) on one page", async () => {
    const text = buildLetter({
      sectorSlug: "wholesale-import-export",
      recipient: "mp",
      tokens: letterTokens({ sectorSlug: "wholesale-import-export", constituency: "Manchester Central", mp: { addressAs: null, displayName: "Lucy Powell" }, sender }),
      personalParagraph: "We export cheese to France. ".repeat(36).slice(0, 1000),
      signOffAddress: false,
      northernIreland: true,
    });
    expect(text).not.toContain("1 High Street");
    const result = await renderLetterPdf(text, { ...sender, date: new Date("2026-11-30T23:30:00Z") });
    expect(result).toMatchObject({ ok: true, pages: 1 });
  });

  it("dates letters in UK time", () => {
    expect(formatLetterDate(new Date("2026-11-30T12:00:00Z"))).toBe("30 November 2026");
    expect(formatLetterDate(new Date("2026-06-30T23:30:00Z"))).toBe("1 July 2026"); // BST
  });

  it("splits the address on line breaks, or commas if typed on one line, and caps its length", () => {
    expect(addressLines("1 High Street,\nManchester\n\nM1 1AE")).toEqual(["1 High Street", "Manchester", "M1 1AE"]);
    expect(addressLines("Unit 4, Mill Lane, Leeds, LS1 1AA")).toEqual(["Unit 4", "Mill Lane", "Leeds", "LS1 1AA"]);
    expect(addressLines("a\nb\nc\nd\ne\nf\ng\nh")).toEqual(["a", "b", "c", "d", "e", "f, g, h"]);
  });
});

describe("letterhead email", () => {
  it("keeps short addresses on one line and splits long ones before the @", () => {
    expect(emailLines("sam@example.com")).toEqual(["sam@example.com"]);
    expect(emailLines("alexandra.montgomery-smythe@finefoods-provisions.co.uk")).toEqual(["alexandra.montgomery-smythe", "@finefoods-provisions.co.uk"]);
  });

  it("changes the PDF when an email is printed", async () => {
    const text = letter();
    const date = new Date("2026-11-30T12:00:00Z");
    const [without, withEmail] = await Promise.all([
      renderLetterPdf(text, { ...sender, date }),
      renderLetterPdf(text, { ...sender, email: "sam@example.com", date }),
    ]);
    expect(without.ok && withEmail.ok && without.sha256 !== withEmail.sha256).toBe(true);
  });
});

describe("every sector fits on one page", () => {
  it("with the NI paragraph, the letterhead and a full 1,000-character story", async () => {
    const { sectors } = await import("@/content/sectors");
    for (const { slug } of sectors) {
      for (const recipient of ["mp", "minister"] as const) {
        const text = buildLetter({
          sectorSlug: slug,
          recipient,
          tokens: letterTokens({ sectorSlug: slug, constituency: "Belfast South and Mid Down", mp: { addressAs: null, displayName: "Claire Hanna" }, sender }),
          personalParagraph: "We export cheese to France. ".repeat(36).slice(0, 1000),
          signOffAddress: false,
          northernIreland: true,
        });
        const result = await renderLetterPdf(text, { ...sender, email: "sam@example.com", date: new Date(), subject: "EU membership and my business" });
        expect(result.ok, `${slug} ${recipient}`).toBe(true);
      }
    }
  }, 60_000);
});
