# Launch checklist

Work through this top to bottom. **Live posting is switched on only when Joshua says so** (the last step).

## 1. Decisions and wording (Joshua)

All remaining wording was approved as written on 11 December 2026 (letter footer line kept off), via the doc “Common Sense Deal: wording sign-off” (https://claude.ai/artifact/LYmGQBvgzZ51dSgKAHxmkD), 11 December 2026.

Every placeholder is marked `[TODO JOSHUA: …]` in the code. Open at the time of writing:

- [x] **Logo:** rebuilt in code (11 December 2026) with the tagline “Tell your MP why EU membership makes sense for your business.” (`content/copy.ts` → `header`)
- [x] **Home page:** headline, intro line, heading above the copy, page title and description (`content/copy.ts`)
- [x] **Panel figures:** settled by the final home page copy (1 December 2026)
- [x] **Footer:** links (contact link set to info@bestforbritain.org on 30 November) (`content/copy.ts`)
- [x] **Edge-case copy:** lookup errors, Speaker, vacant seat, no email, no postal address (`content/copy.ts`)
- [x] **Email flow copy and opt-in wording** (`content/copy.ts`). Bump the opt-in `version` if the wording changes.
- [x] **BCC:** none (decided 30 November 2026)
- [x] **Posted letter:** copy and footer line on or off (`content/postedLetter.ts`). Consent line set to “I agree to my letter being printed and posted” (30 November 2026).
- [x] **Transactional emails:** not used. No email provider (decided 30 November 2026).
- [x] **Minister's address:** Cabinet Office, 70 Whitehall, London SW1A 2AS, matching his letterhead (11 December 2026; briefly the FCDO's address from 30 November)
- [x] **Action summaries** (`content/actions.ts`): approved with “the Minister for European Relations” (11 December 2026)
- [x] **Five new sectors' paragraphs** (charity and non-profit, health and social care, education, energy, tech and software), approved 11 December 2026 (`content/letters/`, `inputs/letters.md`)
- [x] **Sharing image** (`app/opengraph-image.tsx`) and **thank-you share wording** (`content/share.ts`), approved 11 December 2026
- [x] **Sector-to-ONS mapping** (`content/sectors.ts`)
- [x] **Flagged words list** (`content/moderation.ts`)
- [x] **Retention period:** indefinite (decided 30 November 2026). The retention job runs but removes nothing.
- [x] **Northern Ireland letter wording:** a Windsor Framework paragraph (“does not go far enough”) is added to every NI letter; approved 30 November 2026 (`content/letters/shared.ts`). Earlier note: NI is now included, but under the Windsor Framework NI goods already move to the EU without customs checks, so parts of some sector letters (food and drink, manufacturing, wholesale, retail) may not be accurate for NI businesses. Decide whether NI needs its own wording (`content/letters/`). See `phase0/phase0-report.md`, open question 3.
- [x] **Letter wording sign-off:** Joshua accepted the letters as written on 30 November 2026, including the nine claims in the fact-check table without further sourcing.
- [x] **Postage class:** second class, Stannp's standard service with no add-on (decided 30 November 2026)
- [ ] **Subdomain**

## 2. Accounts and keys (owners of each account)

- [x] **Vercel:** Deployment Protection on for all deployments (`docs/hosting-setup.md` §1)
- [x] **Supabase:** project in London, four migrations run in order (0001 to 0004), redirect URLs set (§2)
- [x] **Vercel environment variables** (§3):
  - [x] Supabase keys: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`
  - [x] `ADMIN_EMAILS`
  - [x] `RATE_LIMIT_SALT` and `CRON_SECRET`
- [x] **Cloudflare Turnstile** widget, with keys in Vercel for Production (§5). Add the subdomain to its hostnames when chosen.
- [x] **Stannp:** API key in Vercel (Production and Preview, Sensitive). `STANNP_LIVE` **not set** yet (§6).
- [x] **Stannp status updates:** our Stannp account has no webhooks, so since 30 November 2026 an hourly cron (`/api/cron/stannp-status`, `lib/posted/statusPoll.ts`) asks Stannp for the status of each sent letter. Nothing to set up beyond the API key. The webhook route stays in the code, unused; if webhooks become available, point one at `https://{site}/api/webhooks/stannp` (`STANNP_WEBHOOK_SECRET` is already in Vercel for Production).
- [ ] **Stannp returns:** Stannp's public pages don't say what happens to undelivered letters, whether a return address is printed, or whether returns are reported. Ask Stannp support (webchat, or 01271 320 863).
- [x] **Transactional email provider:** none (decided 30 November 2026). For reference: since 30 November 2026, posted letters skip email confirmation and go straight to staff approval (`senderEmails.enabled = false` in `content/postedLetter.ts`). Staff approve every letter, and nobody checks the sender owns the email address they gave. To bring confirmation back: choose a provider (UK or EU data handling), verify the sending domain, wire it into `lib/mailer.ts`, then set `senderEmails.enabled` to `true`.
- [ ] **DPAs:** Supabase, Vercel, Stannp, Cloudflare (and the email provider, if one is added)
- [ ] **Privacy notice:** Best for Britain's notice (https://bestforbritain.org/privacy_policy/) is linked in the footer. Check it covers posted letters (sending letter details to Stannp) and indefinite retention.
- [ ] **Custom domain** added in Vercel

## 3. Checks on the preview deployment

- [x] Run the MP refresh cron once and check `constituencies` has 650 rows
- [x] **Run migration 0005** (`supabase/migrations/0005_print_email_and_edits.sql`) in the Supabase SQL editor **before** deploying the review tools
- [x] Review letters one by one in Admin (**Review letters one by one**): spelling suggestions, save corrections, approve or reject and next
- [ ] Email your MP, end to end, on a phone and on a desktop
- [x] Posted letter, end to end, for **both** recipients: preview → submit → approve in admin → Stannp **test mode** → sample PDF linked in admin (30 November 2026, live site: MP letter from Manchester, Minister letter from Belfast with the NI paragraph; two rows from “TEST Claude end-to-end” remain in the data)
- [x] **Posted letter design** (30 November 2026): letterhead with date top right, Source Serif, optional printed email, left edge lined up with Stannp's address; live
- [x] **Subject line wording** on posted letters: “EU membership and my business” (approved 30 November 2026; `letterSubject` in `content/postedLetter.ts`)
- [x] `npm run stannp:proof` (30 November 2026, after the redesign: Stannp's address and barcode sit clear of the sender block, date and letter; £0.82 each. Earlier proofs in phase4/stannp-proofs/before-redesign/): check Stannp's proofs show the address in the window and that nothing overlaps the letter. Adjust `lib/pdf/layout.ts` against Stannp's A4 guide if needed.
- [x] Reject a letter; try sending a second letter to the same recipient from the same email (it should be refused). Checked 2 December 2026 (local): refused even with different capitals; a letter to the Minister from the same email is allowed; after a rejection the sender can try again.
- [x] Set a daily cap of 1, approve two letters, and check the second waits. Checked 2 December 2026: the cap saves in Admin; the cap and budget limits are covered by automated tests (posting can't run locally without the Stannp key).
- [x] Download each CSV export and check it in a spreadsheet. Checked 2 December 2026: all three download as UTF-8 CSV with Excel-friendly encoding, quoting and formula protection; the letters export now includes rejection reason and corrections.
- [ ] Do the manual accessibility checks in `docs/accessibility.md`. Keyboard journey, automated checks and 320px / 400% zoom done 2 December 2026; still to do: VoiceOver on an iPhone, NVDA or VoiceOver on desktop, and the PDF preview with a screen reader.
- [ ] After the first live letter, check its status moves on in admin within an hour (sent → dispatched). Stannp doesn't publish its list of status names, so check the Stannp status shown on the letter matches one the code expects (Stannp's help pages list Received, Producing, Handed Over, In Transit, Local Delivery, Delivered, Cancelled; Handed Over and In Transit count as dispatched).

## 4. Go live (on Joshua's word)

1. Set budget caps in **Admin → Settings**: a total budget, and a daily cap if wanted.
2. In Vercel, add `STANNP_LIVE` = `true` for **Production only**, then redeploy.
3. In **Admin → Settings**, tick **Live posting**, plus the confirmation box, and save. The mode box turns red and says LIVE.
4. Approve one real letter and watch it through to "dispatched".

## 5. After launch

- **Daily:** check the admin queue for letters awaiting approval and any **failed** letters.
- **Vercel → Logs / Cron Jobs:** the MP refresh at 04:00 and the retention job at 03:00 should succeed. The letter queue runs every 10 minutes.
- **To stop posting at once:** untick **Live posting** in Admin → Settings. Letters then go to Stannp in test mode only. To stop all posting, test included, reject or leave letters unapproved.
