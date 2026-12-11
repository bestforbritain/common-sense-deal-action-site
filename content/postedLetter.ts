/**
 * Settings and copy for the "Send a posted letter" action.
 * Wording approved by Joshua, 11 December 2026.
 */

/** Small line at the foot of every posted letter. Kept off (Joshua's decision, 11 December 2026). */
export const letterFooter = {
  enabled: false,
  text: "Sent via commonsensedeal.com, a Best for Britain campaign",
};

/**
 * Bold subject line printed under "Dear …" on every posted letter, so caseworkers can see
 * at a glance what it's about. Not editable by the sender.
 * Wording approved by Joshua, 30 November 2026.
 */
export const letterSubject = {
  enabled: true,
  text: "EU membership and my business",
};

/**
 * Emails to the sender: the confirmation link, "we've received it" and "it's been posted".
 *
 * Off (decision 30 November 2026) until a transactional email provider is set up
 * (lib/mailer.ts). While off, submitted letters go straight to the admin approval queue
 * without the sender confirming their email address, so staff approve every letter
 * (auto-send doesn't apply) and nobody checks the sender is who they say they are.
 * Switch on once the provider works to bring back confirmation by email.
 */
export const senderEmails = { enabled: false };

export const postedCopy = {
  needsPostcode: "Confirm your business postcode above to write your letter.",
  recipientHeading: "Who do you want to write to?",
  recipientMp: "Your MP, {name}",
  recipientMinister: "{name}, {role}",
  recipientMpUnavailable: "We can’t post a letter to your MP from here, but you can write to the Minister.",
  detailsHeading: "Your details",
  fields: {
    senderName: "Your full name",
    role: "Your role",
    roleHint: "For example, owner, director or manager.",
    businessName: "Business name",
    businessAddress: "Business address",
    businessAddressHint: "We print this on the letter so the recipient can reply. We’ve added your postcode.",
    email: "Your email address",
    emailHint: "We’ll email you a link to confirm your letter. We only print it on the letter if you tick the box below.",
    // Used while sender emails are off.
    emailHintNoConfirm: "So we can contact you about your letter if we need to. We only print it on the letter if you tick the box below.",
    printEmail: "Print my email address on the letter, so they can reply by email",
  },
  letterHeading: "Your letter",
  letterHint: "You can change any of the wording. Your letter must fit on one side of A4.",
  letterLength: "{count} characters",
  previewButton: "Preview my letter",
  previewing: "Making your preview…",
  previewHeading: "Your letter as it will be posted",
  previewIntro: "This is exactly what we’ll print and post. If you change anything, preview it again.",
  previewDownload: "Download the letter as a PDF",
  // Sticky step indicator (feedback, 11 December 2026).
  steps: { label: "Steps to send your letter", details: "Your details", letter: "Your letter", check: "Check and send" },
  checkHeading: "Check and send",
  // Live warnings as the letter grows (about 2,400 characters amber, 2,750 red; a page
  // holds about 2,800). Shown at the top of "Your letter" and under the story field
  // (feedback, 11 December 2026).
  nearlyFull: "Your letter is nearly a full page.",
  emailInstead: "To send a longer message, email your MP",
  overFull: "Your letter is too long to fit on one page.",
  overFullEmail: "Shorten it, or email your MP instead to send a longer message",
  overFullNoEmail: "Shorten it so it fits on one side of A4.",
  previewStale: "You’ve changed your letter since the preview. Preview it again before you send it.",
  tooLong: "Your letter is too long to fit on one side of A4. Shorten it, then preview it again.",
  consent: "I agree to my letter being printed and posted",
  consentMissing: "Tick the box to agree to your letter being printed and posted",
  submit: "Send my letter",
  submitting: "Sending…",
  errors: {
    required: "Enter your {field}",
    emailFormat: "Enter an email address in the right format, like name@example.com",
    duplicate: "You’ve already sent a letter to this recipient from that email address.",
    previewChanged: "Your letter has changed since you previewed it. Preview it again before you send it.",
    unavailable: "We couldn’t send your letter just now. Try again in a minute.",
    botCheck: "We couldn’t check you’re not a bot. Reload the page and try again.",
  },
  // Page shown after submitting.
  checkEmailHeading: "Check your email",
  checkEmail: "We’ve sent a link to {email}. Click it within 48 hours to confirm your letter. We won’t post anything until you do.",
  // Shown instead while sender emails are off.
  receivedHeading: "Thank you, we’ve received your letter",
  received: "A member of the Best for Britain team will check your letter to {recipient} before we print and post it.",
};

/** Confirmation page: /letters/confirm/{token} */
export const confirmCopy = {
  pendingTitle: "Confirm your letter",
  pending: "Confirm that you want Best for Britain to print and post your letter to {recipient}.",
  button: "Confirm my letter",
  confirming: "Confirming…",
  title: "Your letter is on its way to approval",
  body: "Thank you. A member of the Best for Britain team will check your letter before we print and post it. We’ll email you when it’s been posted.",
  bodyAutoSend: "Thank you. We’ll print and post your letter, and email you when it’s on its way.",
  capDelay: "We’re posting a lot of letters at the moment, so yours may take a few extra days.",
  expiredTitle: "This link has expired",
  expired: "Confirmation links last 48 hours. You can write your letter again from the home page.",
  invalidTitle: "We can’t find that letter",
  invalid: "The link may be incomplete. Check you’ve copied the whole link from the email.",
  alreadyTitle: "You’ve already confirmed this letter",
  already: "There’s nothing more to do. We’ll email you when it’s been posted.",
  homeLink: "Go to the home page",
};

/** Transactional emails. Not used: no email provider (decision 30 November 2026). */
export const emailCopy = {
  from: "Common Sense Deal <letters@example.invalid>", // set a real sending domain if emails are switched on
  confirm: {
    subject: "Confirm your letter to {recipient}",
    body: [
      "Hello {name},",
      "Thank you for writing to {recipient}. Please confirm your letter by opening this link within 48 hours:",
      "{link}",
      "We won’t print or post anything until you do. If you didn’t ask for this, you can ignore this email.",
      "Best for Britain",
    ],
  },
  received: {
    subject: "We’ve received your letter to {recipient}",
    body: [
      "Hello {name},",
      "Thank you for confirming your letter to {recipient}. A member of the Best for Britain team will check it before we print and post it.",
      "We’ll email you again when it’s been posted.",
      "Best for Britain",
    ],
  },
  posted: {
    subject: "Your letter to {recipient} has been posted",
    body: ["Hello {name},", "Your letter to {recipient} has been printed and posted.", "Thank you for taking part.", "Best for Britain"],
  },
};
