"use client";

/**
 * Shared between the actions on one MP page:
 *   - the sender's details and story, so the letter and the email use the same ones and
 *     switching to email doesn't start again from empty fields (feedback, 11 December 2026);
 *   - whether the email action (behind "Send an email instead") is open, so the letter's
 *     "nearly a full page" warning can open it.
 */
import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { SenderDetails } from "@/lib/letters";

export type Draft = { sender: SenderDetails | null; email: string; personal: string };

type ActionDraft = {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
  emailOpen: boolean;
  openEmail: () => void;
};

const EMPTY: Draft = { sender: null, email: "", personal: "" };
const Context = createContext<ActionDraft | null>(null);

function useDraftState(): ActionDraft {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [emailOpen, setEmailOpen] = useState(false);
  const openEmail = () => {
    setEmailOpen(true);
    // Bring the email section into view and move focus to it once it has opened.
    requestAnimationFrame(() => {
      const section = document.getElementById("action-email-mp-section");
      section?.scrollIntoView({ behavior: "smooth", block: "start" });
      section?.focus({ preventScroll: true });
    });
  };
  return { draft, setDraft, emailOpen, openEmail };
}

export function ActionDraftProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useDraftState()}>{children}</Context.Provider>;
}

/** Outside a provider, each action keeps its own state. */
export function useActionDraft(): ActionDraft {
  const own = useDraftState();
  return useContext(Context) ?? own;
}

/** The sender details and story, plus setters, from the shared draft. */
export function useSenderDraft(defaultAddress: string) {
  const { draft, setDraft } = useActionDraft();
  const sender = draft.sender ?? { senderName: "", role: "", businessName: "", businessAddress: defaultAddress };
  return {
    sender,
    updateSender: (key: keyof SenderDetails) => (value: string) =>
      setDraft((d) => ({ ...d, sender: { ...(d.sender ?? sender), [key]: value } })),
    email: draft.email,
    setEmail: (email: string) => setDraft((d) => ({ ...d, email })),
    personal: draft.personal,
    setPersonal: (personal: string) => setDraft((d) => ({ ...d, personal })),
  };
}
