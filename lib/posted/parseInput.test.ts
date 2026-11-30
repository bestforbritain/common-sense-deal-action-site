import { describe, expect, it } from "vitest";
import { parsePostedInput } from "./parseInput";

const body = {
  constituencySlug: "manchester-central",
  sectorSlug: "retail",
  recipientType: "mp",
  senderName: "Sam",
  role: "Owner",
  businessName: "Shop",
  businessAddress: "M1 1AE",
  email: "sam@example.com",
  letterText: "Dear MP",
};

describe("parsePostedInput", () => {
  it("prints the email only when printEmail is exactly true", () => {
    expect(parsePostedInput(body)?.printEmail).toBe(false);
    expect(parsePostedInput({ ...body, printEmail: "yes" })?.printEmail).toBe(false);
    expect(parsePostedInput({ ...body, printEmail: true })?.printEmail).toBe(true);
  });

  it("refuses a malformed body", () => {
    expect(parsePostedInput({ ...body, recipientType: "king" })).toBeNull();
    expect(parsePostedInput(null)).toBeNull();
  });
});
