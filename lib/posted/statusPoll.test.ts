import { beforeEach, describe, expect, it, vi } from "vitest";
import { pollStannpStatuses } from "./statusPoll";
import { createMemoryStore, type PostedStore } from "./store";
import type { NewLetter } from "./types";

const base: NewLetter = {
  recipientType: "minister",
  recipientKey: "minister",
  recipientName: "The Minister",
  recipientAddress: { firstname: "The Minister", address1: "70 Whitehall", city: "London", postcode: "SW1A 2AS", country: "GB" },
  onsCode: "E14001352",
  constituencyName: "Manchester Central",
  sector: "retail",
  senderName: "Sam Taylor",
  senderRole: "Owner",
  businessName: "Taylor's Bakery",
  businessAddress: "M1 1AE",
  email: "sam@example.com",
  letterText: "Dear Minister",
  printEmail: false,
  pdfSha256: "abc",
  flags: [],
  confirmTokenHash: "hash",
  confirmExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
};

let store: PostedStore;
const add = async (key: string, patch: Record<string, unknown>) => {
  const { id } = await store.insertLetter({ ...base, recipientKey: key, confirmTokenHash: key }, new Uint8Array([1]));
  await store.transition(id, ["awaiting_confirmation"], patch);
  return id;
};

beforeEach(() => {
  store = createMemoryStore();
});

describe("pollStannpStatuses", () => {
  it("moves sent letters on from Stannp's status, and skips test-mode and finished letters", async () => {
    const sent = await add("a", { status: "sent", stannpId: 101, stannpTest: false });
    const out = await add("b", { status: "dispatched", stannpId: 102, stannpTest: false, stannpStatus: "dispatched" });
    await add("c", { status: "sent", stannpId: 0, stannpTest: true });
    await add("d", { status: "dispatched", stannpId: 104, stannpTest: false, stannpStatus: "delivered" });
    await add("e", { status: "awaiting_approval" });
    const getStatus = vi.fn(async (id: number) => (id === 101 ? "dispatched" : "delivered"));

    expect(await pollStannpStatuses(store, { getStatus })).toEqual({ checked: 2, updated: 2, failed: 0 });
    expect(getStatus.mock.calls.map(([id]) => id).sort()).toEqual([101, 102]);
    expect((await store.getLetter(sent))!.status).toBe("dispatched");
    expect((await store.getLetter(out))!.stannpStatus).toBe("delivered");
  });

  it("marks a cancelled letter failed", async () => {
    const id = await add("a", { status: "sent", stannpId: 101, stannpTest: false });
    await pollStannpStatuses(store, { getStatus: async () => "cancelled" });
    expect((await store.getLetter(id))!.status).toBe("failed");
  });

  it("doesn't count an unchanged status, and carries on past a failed lookup", async () => {
    await add("a", { status: "sent", stannpId: 101, stannpTest: false, stannpStatus: "printing" });
    const b = await add("b", { status: "sent", stannpId: 102, stannpTest: false });
    const getStatus = async (id: number) => {
      if (id === 101) throw new Error("Stannp down");
      return "printing";
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await pollStannpStatuses(store, { getStatus })).toEqual({ checked: 2, updated: 1, failed: 1 });
    expect((await store.getLetter(b))!.stannpStatus).toBe("printing");
    expect(await pollStannpStatuses(store, { getStatus: async () => "printing" })).toEqual({ checked: 2, updated: 0, failed: 0 });
  });
});

describe("Stannp's tracking status names", () => {
  it("treats Handed Over and In Transit as dispatched, whatever the spelling", async () => {
    const a = await add("a", { status: "sent", stannpId: 101, stannpTest: false });
    const b = await add("b", { status: "sent", stannpId: 102, stannpTest: false });
    await pollStannpStatuses(store, { getStatus: async (id) => (id === 101 ? "Handed Over" : "in_transit") });
    expect((await store.getLetter(a))!).toMatchObject({ status: "dispatched", stannpStatus: "handed_over" });
    expect((await store.getLetter(b))!.status).toBe("dispatched");
  });

  it("records Producing without moving the letter on", async () => {
    const a = await add("a", { status: "sent", stannpId: 101, stannpTest: false });
    await pollStannpStatuses(store, { getStatus: async () => "Producing" });
    expect((await store.getLetter(a))!).toMatchObject({ status: "sent", stannpStatus: "producing" });
  });
});
