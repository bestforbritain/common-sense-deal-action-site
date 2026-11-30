-- 0005: posted-letter review tools (30 November 2026).
-- print_email: the sender ticked "print my email address on the letter", so the
--   letterhead can be rebuilt exactly when staff correct a letter.
-- edited_at / edited_by: set when staff correct a letter's text before approving it.
alter table public.letters add column print_email boolean not null default false;
alter table public.letters add column edited_at timestamptz;
alter table public.letters add column edited_by text;
