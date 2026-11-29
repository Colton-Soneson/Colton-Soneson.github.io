-- HARDENING (after schema.sql): run once in the Supabase dashboard's SQL Editor. It takes away everything the accounts and the saves do not
-- need, so a player's own access (their sign-in, the site's publishable key) can do nothing but what the game does: read their own profile, and
-- read, write and clear their own three save slots. It can be run again.

-- 1. Nothing at all for visitors not signed in, on either table (the rules refuse them anyway: this takes away even the asking)
revoke all on table public.profiles from anon;
revoke all on table public.saves from anon;

-- 2. A profile is made by the database alone, as an account is made (make_profile): a player can read theirs, never write it
revoke insert, update, delete, truncate, references, trigger on table public.profiles from authenticated;
-- (and the saves: only reading, adding, changing and clearing their own rows, which the rules in schema.sql hold them to)
revoke truncate, references, trigger on table public.saves from authenticated;

-- 3. The function that makes a profile is for the database's own use, never to be called from outside
revoke execute on function public.make_profile() from public, anon, authenticated;

-- 4. A save is what the game makes and nothing else: the game's packed save (base64 of 'HSV1', its version 1, gzipped JSON), and small. A slot
--    cannot be used to keep anything else (other files, junk), nor to fill the database (a save is a few kilobytes: 512 KB at the most)
alter table public.saves drop constraint if exists saves_data_check;
alter table public.saves drop constraint if exists saves_data_is_a_save;
alter table public.saves add constraint saves_data_is_a_save check (data ~ '^SFNWMQ[A-Za-z0-9+/]*={0,2}$' and octet_length(data) <= 524288);
