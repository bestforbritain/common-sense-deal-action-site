import { describe, expect, it } from "vitest";
import ons from "@/data/ons-pcon-2024.json";
import snapshot from "@/data/constituencies.json";
import type { Constituency } from "@/lib/constituencies/types";
import { REGIONS, matchingOnsCodes, partyOptions, regionFor } from "./letterFilters";
import { createMemoryStore } from "@/lib/posted/store";

const constituencies = snapshot as Constituency[];

describe("regions", () => {
  it("gives every 2024 constituency one of the twelve regions", () => {
    for (const { code } of ons) expect(REGIONS).toContain(regionFor(code));
  });

  it("matches the 2024 seat numbers for each region", () => {
    const seats = (region: string) => ons.filter((o) => regionFor(o.code) === region).length;
    expect(seats("South East")).toBe(91);
    expect(seats("London")).toBe(75);
    expect(seats("North East")).toBe(27);
    expect(seats("Scotland")).toBe(57);
    expect(seats("Wales")).toBe(32);
    expect(seats("Northern Ireland")).toBe(18);
  });

  it("places known seats correctly", () => {
    expect(regionFor("E14001352")).toBe("North West"); // Manchester Central
    expect(regionFor("N05000001")).toBe("Northern Ireland"); // Belfast East
  });
});

describe("parties", () => {
  it("counts Labour (Co-op) MPs as Labour and lists the largest party first", () => {
    const parties = partyOptions(constituencies);
    expect(parties[0]).toBe("Labour");
    expect(parties).not.toContain("Labour (Co-op)");
  });
});

describe("matchingOnsCodes", () => {
  it("doesn't filter when neither is chosen", () => {
    expect(matchingOnsCodes(constituencies, {})).toBeUndefined();
  });

  it("combines region and party", () => {
    const codes = matchingOnsCodes(constituencies, { region: "North West", party: "Labour" })!;
    expect(codes).toContain("E14001352"); // Manchester Central, Labour (Co-op)
    expect(codes.every((c) => regionFor(c) === "North West")).toBe(true);
  });

  it("returns nothing for a party with no seats in the region", () => {
    expect(matchingOnsCodes(constituencies, { region: "Scotland", party: "Sinn Féin" })).toEqual([]);
  });
});

describe("listLetters with constituency codes", () => {
  it("returns only letters from those constituencies", async () => {
    const store = createMemoryStore();
    const base = {
      recipientType: "mp" as const,
      recipientKey: "mp:1",
      recipientName: "Test MP",
      recipientAddress: { firstname: "Test", lastname: "MP", address1: "House of Commons", city: "London", postcode: "SW1A 0AA", country: "GB" as const },
      sector: "retail",
      senderName: "Sam",
      senderRole: "Owner",
      businessName: "Shop",
      businessAddress: "1 High Street",
      email: "sam@example.com",
      letterText: "Dear MP",
  printEmail: false,
      pdfSha256: "x",
      flags: [],
      confirmTokenHash: "",
      confirmExpiresAt: new Date().toISOString(),
    };
    await store.insertLetter({ ...base, onsCode: "E14001352", constituencyName: "Manchester Central", recipientKey: "mp:1", confirmTokenHash: "a" }, new Uint8Array());
    await store.insertLetter({ ...base, onsCode: "N05000001", constituencyName: "Belfast East", recipientKey: "mp:2", confirmTokenHash: "b" }, new Uint8Array());
    expect((await store.listLetters({ onsCodes: ["N05000001"] })).map((l) => l.constituencyName)).toEqual(["Belfast East"]);
    expect(await store.listLetters({ onsCodes: [] })).toEqual([]);
    expect(await store.listLetters({})).toHaveLength(2);
  });
});
