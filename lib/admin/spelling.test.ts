import { describe, expect, it } from "vitest";
import { sectors } from "@/content/sectors";
import { buildLetter, letterTokens } from "@/lib/letters";
import { findSpellingIssues, replaceWord } from "./spelling";

describe("findSpellingIssues", () => {
  it("finds no problems in any of our own letters", () => {
    const sender = { senderName: "Sam Taylor", role: "Owner", businessName: "Taylor's Bakery", businessAddress: "1 High Street" };
    for (const { slug } of sectors) {
      for (const recipient of ["mp", "minister"] as const) {
        const text = buildLetter({ sectorSlug: slug, recipient, northernIreland: true, tokens: letterTokens({ sectorSlug: slug, constituency: "Manchester Central", mp: { addressAs: null, displayName: "Lucy Powell" }, sender }) });
        expect(findSpellingIssues(text), `${slug} ${recipient}`).toEqual([]);
      }
    }
  });

  it("flags misspellings in British English, with suggestions and counts", () => {
    const issues = findSpellingIssues("We recieve orders. We recieve fewer now. Teh paperwork is a nightmare.");
    expect(issues.map((i) => i.word)).toEqual(["recieve", "Teh"]);
    expect(issues[0]).toMatchObject({ count: 2 });
    expect(issues[0].suggestions).toContain("receive");
    expect(findSpellingIssues("We organise colourful events.")).toEqual([]);
  });

  it("skips names mid-sentence, acronyms, numbers and the sender's own details", () => {
    expect(findSpellingIssues("We sell to Fance and the NHS, worth £92bn, says Zyxworth.", ["Zyxworth"])).toEqual([]);
    expect(findSpellingIssues("Qwertyville Bakery is ours.", ["Qwertyville Bakery"])).toEqual([]);
  });
});

describe("replaceWord", () => {
  it("replaces whole words only", () => {
    expect(replaceWord("teh cat sat on teh mat; tehran", "teh", "the")).toBe("the cat sat on the mat; tehran");
  });
});
