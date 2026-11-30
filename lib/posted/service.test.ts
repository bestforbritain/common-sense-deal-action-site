import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/mailer", () => ({ sendEmail: vi.fn(async () => {}) }));

import { sendEmail } from "@/lib/mailer";
import { buildLetter, letterTokens } from "@/lib/letters";
import { renderLetterPdf } from "@/lib/pdf/letterPdf";
import { letterSubject } from "@/content/postedLetter";
import type { PostLetterInput, PostLetterResult } from "@/lib/stannp";
import {
  approveLetters,
  confirmLetter,
  correctLetter,
  nextLetterForReview,
  expireUnconfirmed,
  mpRecipient,
  letterHeader,
  previewLetter,
  processQueue,
  rejectLetter,
  submitLetter,
  type PostedInput,
} from "./service";
import { createMemoryStore, type PostedStore } from "./store";

const sender = { senderName: "Sam Taylor", role: "Owner", businessName: "Taylor's Bakery", businessAddress: "1 High Street\nManchester\nM1 1AE" };
const letterText = buildLetter({
  sectorSlug: "retail",
  recipient: "mp",
  tokens: letterTokens({ sectorSlug: "retail", constituency: "Manchester Central", mp: { addressAs: null, displayName: "Lucy Powell" }, sender }),
});

const input = (overrides: Partial<PostedInput> = {}): PostedInput => ({
  constituencySlug: "manchester-central",
  sectorSlug: "retail",
  recipientType: "mp",
  ...sender,
  role: sender.role,
  email: "sam@example.com",
  letterText,
  ...overrides,
});

let sha: string;
let store: PostedStore;
const fakePost = vi.fn(async (i: PostLetterInput): Promise<PostLetterResult> => ({ test: !i.livePostingSetting, stannpId: 0, costPence: 81, pdfUrl: "https://example.test/proof.pdf", status: "test" }));

async function submitted(overrides: Partial<PostedInput> = {}) {
  const result = await submitLetter({ ...input(overrides), previewSha256: sha }, { origin: "http://localhost:3000", store, senderEmails: true });
  if (!result.ok) throw new Error(result.error);
  const token = (vi.mocked(sendEmail).mock.calls.at(-1)![0].text.match(/confirm\/([\w-]+)/) ?? [])[1];
  return { id: result.letterId, token };
}

beforeEach(async () => {
  vi.clearAllMocks();
  store = createMemoryStore();
  const preview = await previewLetter(input());
  if (!preview.ok) throw new Error("render failed");
  sha = preview.sha256;
});

describe("previewLetter", () => {
  it("prints the email only if the sender asked, and adds the subject line", () => {
    const date = new Date();
    expect(letterHeader(input(), date)).toMatchObject({ email: undefined, subject: letterSubject.text });
    expect(letterHeader(input({ printEmail: true }), date).email).toBe("sam@example.com");
  });

  it("returns the PDF and its hash", async () => {
    const preview = await previewLetter(input());
    expect(preview.ok && preview.sha256).toBe(sha);
  });

  it("prints the business and the date at the top, so the hash depends on the date", async () => {
    const other = await previewLetter(input(), new Date(Date.now() - 2 * 86_400_000));
    expect(other.ok && other.sha256).not.toBe(sha);
    const pdf = await renderLetterPdf(letterText);
    expect(pdf.ok && pdf.sha256).not.toBe(sha);
  });

  it("refuses a recipient that isn't available", async () => {
    expect(await previewLetter(input({ constituencySlug: "nowhere" }))).toEqual({ ok: false, error: "bad-request" });
  });
});

describe("submitLetter", () => {
  it("saves the letter awaiting confirmation and emails a confirmation link", async () => {
    const { id, token } = await submitted();
    const letter = await store.getLetter(id);
    expect(letter).toMatchObject({ status: "awaiting_confirmation", recipientKey: "mp:4263", recipientName: "Lucy Powell MP", pdfSha256: sha });
    expect(letter!.recipientAddress).toMatchObject({ address1: "House of Commons", city: "London", postcode: "SW1A 0AA" });
    expect(token).toBeTruthy();
    // Only a hash of the token is stored.
    expect(letter!.confirmTokenHash).not.toContain(token);
    expect(vi.mocked(sendEmail).mock.calls[0][0].to).toBe("sam@example.com");
  });

  it("refuses if the letter changed since the preview", async () => {
    const result = await submitLetter({ ...input({ letterText: letterText + " Extra." }), previewSha256: sha }, { origin: "", store, senderEmails: true });
    expect(result).toEqual({ ok: false, error: "preview-changed" });
  });

  it("accepts a preview made the day before (just before midnight), but not older", async () => {
    const now = new Date();
    const dayBefore = await previewLetter(input(), new Date(now.getTime() - 86_400_000));
    const twoDays = await previewLetter(input(), new Date(now.getTime() - 2 * 86_400_000));
    if (!dayBefore.ok || !twoDays.ok) throw new Error("render failed");
    expect(await submitLetter({ ...input(), previewSha256: twoDays.sha256 }, { origin: "", store, now, senderEmails: false })).toEqual({ ok: false, error: "preview-changed" });
    const ok = await submitLetter({ ...input(), previewSha256: dayBefore.sha256 }, { origin: "", store, now, senderEmails: false });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect((await store.getLetter(ok.letterId))!.pdfSha256).toBe(dayBefore.sha256);
  });

  it("lists missing fields", async () => {
    const result = await submitLetter({ ...input({ senderName: " ", email: "nope" }), previewSha256: sha }, { origin: "", store, senderEmails: true });
    expect(result).toEqual({ ok: false, error: "fields", fields: ["senderName", "email"] });
  });

  it("allows one letter per email address per recipient", async () => {
    await submitted();
    const again = await submitLetter({ ...input({ email: "SAM@example.com" }), previewSha256: sha }, { origin: "", store, senderEmails: true });
    expect(again).toEqual({ ok: false, error: "duplicate" });
    // The Minister is a different recipient.
    const ministerText = letterText.replace("Dear Lucy Powell", "Dear Minister");
    const rendered = await previewLetter(input({ recipientType: "minister", letterText: ministerText }));
    const toMinister = await submitLetter({ ...input({ recipientType: "minister", letterText: ministerText }), previewSha256: rendered.ok ? rendered.sha256 : "" }, { origin: "", store, senderEmails: true });
    expect(toMinister.ok).toBe(true);
  });
});

describe("with sender emails off (no email provider yet)", () => {
  it("puts the letter straight into the approval queue and sends no email", async () => {
    await store.saveSettings({ totalBudgetPence: 10_000, autoSend: true }, "staff");
    const result = await submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: false });
    expect(result.ok).toBe(true);
    // Never auto-sent, even with auto-send on, because nobody has confirmed the sender.
    expect((await store.getLetter(result.ok ? result.letterId : ""))!.status).toBe("awaiting_approval");
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("still allows only one letter per email address per recipient", async () => {
    await submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: false });
    expect(await submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: false })).toEqual({ ok: false, error: "duplicate" });
  });
});

describe("when the confirmation email fails", () => {
  it("sets the letter aside so the sender can try again", async () => {
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error("provider down"));
    await expect(submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: true })).rejects.toThrow("provider down");
    expect((await store.listLetters({}))[0]).toMatchObject({ status: "expired", failureReason: "Confirmation email could not be sent" });
    expect((await submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: true })).ok).toBe(true);
  });
});

describe("confirmLetter", () => {
  it("moves the letter to awaiting approval, once", async () => {
    const { id, token } = await submitted();
    expect(await confirmLetter(token, { store })).toEqual({ kind: "confirmed", autoSend: false, capDelay: false });
    expect((await store.getLetter(id))!.status).toBe("awaiting_approval");
    expect(await confirmLetter(token, { store })).toEqual({ kind: "already" });
  });

  it("expires after 48 hours", async () => {
    const { id, token } = await submitted();
    expect(await confirmLetter(token, { store, now: new Date(Date.now() + 49 * 3600_000) })).toEqual({ kind: "expired" });
    expect((await store.getLetter(id))!.status).toBe("expired");
  });

  it("rejects unknown tokens", async () => {
    expect(await confirmLetter("not-a-token", { store })).toEqual({ kind: "invalid" });
  });
});

describe("approval and the queue", () => {
  it("approves, then posts in test mode with the stored PDF and our id as the key", async () => {
    const { id, token } = await submitted();
    await confirmLetter(token, { store });
    await store.transition(id, ["awaiting_approval"], { status: "queued", approvedBy: "staff@bestforbritain.org" });
    const result = await processQueue({ store, post: fakePost });
    expect(result).toEqual({ sent: 1, failed: 0, stoppedByCap: false });
    const call = fakePost.mock.calls[0][0];
    expect(call.letterId).toBe(id);
    expect(call.livePostingSetting).toBe(false);
    expect(Buffer.from(call.pdf.slice(0, 5)).toString()).toBe("%PDF-");
    expect(await store.getLetter(id)).toMatchObject({ status: "sent", stannpId: 0, stannpTest: true, stannpCostPence: 81, stannpPdfUrl: "https://example.test/proof.pdf" });
  });

  it("records approvals in the audit log", async () => {
    const { id, token } = await submitted();
    await confirmLetter(token, { store });
    // No Stannp key in tests, so the letter stays queued after approval.
    expect(await approveLetters([id], "staff@bestforbritain.org", store)).toBe(1);
    expect((await store.getLetter(id))!.status).toBe("queued");
    expect((await store.listAudit())[0]).toMatchObject({ actor: "staff@bestforbritain.org", action: "approve", target: id });
  });

  it("stops at the daily cap and leaves the rest queued", async () => {
    await store.saveSettings({ dailyCap: 1 }, "staff");
    const a = await submitted();
    const b = await submitted({ email: "other@example.com" });
    for (const { id, token } of [a, b]) {
      await confirmLetter(token, { store });
      await store.transition(id, ["awaiting_approval"], { status: "queued" });
    }
    expect(await processQueue({ store, post: fakePost })).toEqual({ sent: 1, failed: 0, stoppedByCap: true });
    expect((await store.listLetters({ status: "queued" })).length).toBe(1);
  });

  it("stops when the total budget is spent", async () => {
    await store.saveSettings({ totalBudgetPence: 0 }, "staff");
    const { id, token } = await submitted();
    await confirmLetter(token, { store });
    await store.transition(id, ["awaiting_approval"], { status: "queued" });
    expect(await processQueue({ store, post: fakePost })).toEqual({ sent: 0, failed: 0, stoppedByCap: true });
  });

  it("marks a letter failed when Stannp rejects it", async () => {
    const { id, token } = await submitted();
    await confirmLetter(token, { store });
    await store.transition(id, ["awaiting_approval"], { status: "queued" });
    await processQueue({ store, post: async () => { throw new Error("Invalid address"); } });
    expect(await store.getLetter(id)).toMatchObject({ status: "failed", failureReason: "Invalid address" });
  });

  it("auto-send queues letters straight after confirmation", async () => {
    await store.saveSettings({ totalBudgetPence: 10_000, autoSend: true }, "staff");
    const { id, token } = await submitted();
    expect((await confirmLetter(token, { store })).kind).toBe("confirmed");
    expect((await store.getLetter(id))!.status).toBe("queued");
  });

  it("rejects with an internal reason", async () => {
    const { id, token } = await submitted();
    await confirmLetter(token, { store });
    expect(await rejectLetter(id, "Abusive language", "staff", store)).toBe(true);
    expect(await store.getLetter(id)).toMatchObject({ status: "rejected", rejectionReason: "Abusive language" });
  });

  it("expires unconfirmed letters", async () => {
    const { id } = await submitted();
    expect(await expireUnconfirmed(store, new Date(Date.now() + 49 * 3600_000))).toBe(1);
    expect((await store.getLetter(id))!.status).toBe("expired");
  });
});

describe("settings", () => {
  it("won't switch on auto-send without a total budget cap", async () => {
    await expect(store.saveSettings({ autoSend: true }, "staff")).rejects.toThrow("budget");
  });
});

describe("mpRecipient", () => {
  const mp = { id: 1, displayName: "Sir Julian Lewis", addressAs: null, party: "Conservative", isSpeaker: false, email: null, thumbnailUrl: "" };
  it("splits a parliamentary address into Stannp fields", () => {
    expect(mpRecipient({ ...mp, postalAddress: ["House of Commons", "Westminster", "London", "SW1A 0AA"] })).toMatchObject({
      firstname: "Sir Julian Lewis",
      lastname: "MP",
      address1: "House of Commons",
      address2: "Westminster",
      city: "London",
      postcode: "SW1A 0AA",
    });
  });
  it("returns null without an address", () => {
    expect(mpRecipient({ ...mp, postalAddress: null })).toBeNull();
  });
});

describe("correctLetter (staff corrections before approval)", () => {
  async function waiting() {
    const result = await submitLetter({ ...input(), previewSha256: sha }, { origin: "", store, senderEmails: false });
    if (!result.ok) throw new Error(result.error);
    return result.letterId;
  }

  it("rebuilds the PDF at a new path, keeps the date, and audits the change", async () => {
    const id = await waiting();
    const before = (await store.getLetter(id))!;
    const result = await correctLetter(id, before.letterText.replace("Dear", "Dear dear"), "staff@bestforbritain.org", store);
    expect(result).toEqual({ ok: true, changed: true });
    const after = (await store.getLetter(id))!;
    expect(after.pdfPath).not.toBe(before.pdfPath);
    expect(after.pdfSha256).not.toBe(before.pdfSha256);
    expect(after).toMatchObject({ editedBy: "staff@bestforbritain.org", status: "awaiting_approval" });
    expect((await store.getPdf(before)).length).toBeGreaterThan(0); // original kept
    const audit = await store.listAudit();
    expect(audit[0]).toMatchObject({ action: "edit", target: id });
    // Unchanged text: nothing to do.
    expect(await correctLetter(id, after.letterText, "staff@bestforbritain.org", store)).toEqual({ ok: true, changed: false });
  });

  it("refuses letters that are no longer awaiting approval, or that would run onto a second page", async () => {
    const id = await waiting();
    expect(await correctLetter(id, "x".repeat(10) + "\n\n" + "Long paragraph. ".repeat(230), "s", store)).toEqual({ ok: false, error: "too-long" });
    await approveLetters([id], "s", store);
    expect(await correctLetter(id, "Changed", "s", store)).toEqual({ ok: false, error: "not-awaiting-approval" });
  });

  it("picks the oldest waiting letter as next, skipping the one just reviewed", async () => {
    const first = await waiting();
    expect(await nextLetterForReview(store, first)).toBeNull();
    expect(await nextLetterForReview(store)).toBe(first);
  });
});
