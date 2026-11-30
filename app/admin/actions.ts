"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfigured, isAllowedAdmin, requireAdmin, supabaseAuthClient } from "@/lib/admin/auth";
import { findSpellingIssues, type SpellingIssue } from "@/lib/admin/spelling";
import { approveLetters, correctLetter, nextLetterForReview, rejectLetter } from "@/lib/posted/service";
import { getPostedStore } from "@/lib/posted/store";

// ------------------------------------------------------------ sign in / out

export async function sendMagicLink(_prev: string | null, form: FormData): Promise<string> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  // Same message either way, so the page doesn't reveal who is on the allowlist.
  const message = "If that address is on the staff list, we’ve sent it a sign-in link.";
  if (!authConfigured() || !isAllowedAdmin(email)) return message;
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await supabaseAuthClient();
  await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${origin}/admin/auth/callback` } });
  return message;
}

export async function signOut() {
  if (authConfigured()) await (await supabaseAuthClient()).auth.signOut();
  redirect("/admin/login");
}

// ------------------------------------------------------------ letters

export async function approveAction(form: FormData) {
  const admin = await requireAdmin();
  const ids = form.getAll("id").map(String).filter(Boolean);
  if (ids.length) await approveLetters(ids, admin.email);
  revalidatePath("/admin");
}

export async function rejectAction(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (id) await rejectLetter(id, String(form.get("reason") ?? ""), admin.email);
  revalidatePath("/admin");
}

export async function requeueAction(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const store = getPostedStore();
  if (id && (await store.transition(id, ["failed"], { status: "queued", failureReason: null }))) {
    await store.addAudit({ actor: admin.email, action: "requeue", target: id, details: {} });
  }
  revalidatePath("/admin");
}

// ------------------------------------------------------------ review one by one

/** Words to leave out of the spelling check: the sender's details, place and recipient. */
async function knownWordsFor(id: string): Promise<string[]> {
  const l = await getPostedStore().getLetter(id);
  return l ? [l.senderName, l.senderRole, l.businessName, l.businessAddress, l.constituencyName, l.recipientName] : [];
}

export async function checkSpellingAction(id: string, text: string): Promise<SpellingIssue[]> {
  await requireAdmin();
  return findSpellingIssues(text, await knownWordsFor(id));
}

const correctErrors = {
  "not-found": "That letter no longer exists.",
  "not-awaiting-approval": "This letter has already been approved or rejected, so it can’t be changed.",
  empty: "The letter can’t be empty.",
  "too-long": "With these changes the letter no longer fits on one page. Shorten it, then try again.",
} as const;

/**
 * The review form: save corrections, or approve / reject and go to the next letter.
 * Unsaved corrections are saved first, so approving never posts an out-of-date PDF.
 */
export async function reviewAction(_prev: string | null, form: FormData): Promise<string | null> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const intent = String(form.get("intent") ?? "");
  const text = form.get("text");
  if (!id) return "Something went wrong. Reload the page and try again.";

  if (typeof text === "string" && intent !== "reject") {
    const result = await correctLetter(id, text, admin.email);
    if (!result.ok) return correctErrors[result.error];
    if (intent === "save") {
      revalidatePath(`/admin/letters/${id}`);
      return result.changed ? "Corrections saved. The PDF below has been rebuilt." : "No changes to save.";
    }
  }

  if (intent === "approve") await approveLetters([id], admin.email);
  else if (intent === "reject") await rejectLetter(id, String(form.get("reason") ?? ""), admin.email);
  else return null;

  revalidatePath("/admin");
  const next = await nextLetterForReview(getPostedStore(), id);
  redirect(next ? `/admin/letters/${next}?reviewed=${intent}` : `/admin?reviewed=done`);
}

/** /admin/review: start at the oldest letter awaiting approval. */
export async function firstForReview(): Promise<string | null> {
  await requireAdmin();
  return nextLetterForReview();
}

// ------------------------------------------------------------ settings

const poundsToPence = (value: FormDataEntryValue | null): number | null => {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};

const wholeNumber = (value: FormDataEntryValue | null): number | null => {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
};

export async function saveSettingsAction(_prev: string | null, form: FormData): Promise<string> {
  const admin = await requireAdmin();
  const store = getPostedStore();
  const before = await store.getSettings();
  const livePosting = form.get("livePosting") === "on";
  if (livePosting && !before.livePosting && form.get("liveConfirm") !== "on") {
    return "To switch on live posting, tick the box confirming you understand it posts real letters and charges the account.";
  }
  const patch = {
    autoSend: form.get("autoSend") === "on",
    livePosting,
    dailyCap: wholeNumber(form.get("dailyCap")),
    totalBudgetPence: poundsToPence(form.get("totalBudget")),
  };
  if (Number.isNaN(patch.dailyCap)) return "The daily cap must be a whole number of letters, or blank for no cap.";
  if (Number.isNaN(patch.totalBudgetPence)) return "The budget cap must be an amount in pounds, or blank for no cap.";
  try {
    const after = await store.saveSettings(patch, admin.email);
    await store.addAudit({ actor: admin.email, action: "settings", target: null, details: { before, after } });
  } catch (error) {
    return error instanceof Error ? error.message : "Saving failed.";
  }
  revalidatePath("/admin/settings");
  return "Settings saved.";
}
