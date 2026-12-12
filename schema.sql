-- MANFESS database schema
-- Run this file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.manfess (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(trim(message)) between 5 and 1000),
  category text not null default 'Confession'
    check (category in ('Love', 'Confession', 'Friendship', 'Random')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- Admin membership is explicitly assigned by the project owner.
create table if not exists public.manfess_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.manfess enable row level security;
alter table public.manfess_admins enable row level security;

-- Anyone can submit a message. New submissions always enter moderation queue.
drop policy if exists "Anyone can submit manfess" on public.manfess;
create policy "Anyone can submit manfess"
on public.manfess for insert to anon, authenticated
with check (
  status = 'pending'
  and char_length(trim(message)) between 5 and 1000
  and category in ('Love', 'Confession', 'Friendship', 'Random')
);

-- Public visitors can only read approved posts.
drop policy if exists "Public can read approved manfess" on public.manfess;
create policy "Public can read approved manfess"
on public.manfess for select to anon, authenticated
using (status = 'approved');

-- Admin users can read every post.
drop policy if exists "Admins can read all manfess" on public.manfess;
create policy "Admins can read all manfess"
on public.manfess for select to authenticated
using (exists (select 1 from public.manfess_admins a where a.user_id = auth.uid()));

-- Only admins can update status or delete entries.
drop policy if exists "Admins can update manfess" on public.manfess;
create policy "Admins can update manfess"
on public.manfess for update to authenticated
using (exists (select 1 from public.manfess_admins a where a.user_id = auth.uid()))
with check (exists (select 1 from public.manfess_admins a where a.user_id = auth.uid()));

drop policy if exists "Admins can delete manfess" on public.manfess;
create policy "Admins can delete manfess"
on public.manfess for delete to authenticated
using (exists (select 1 from public.manfess_admins a where a.user_id = auth.uid()));

-- Admin list itself is not publicly readable.
drop policy if exists "Admins can view own admin row" on public.manfess_admins;
create policy "Admins can view own admin row"
on public.manfess_admins for select to authenticated
using (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.manfess to anon, authenticated;
grant select on public.manfess_admins to authenticated;

-- Realtime publication for live public feed updates (safe: RLS still applies).
do $$ begin
  alter publication supabase_realtime add table public.manfess;
exception when duplicate_object then null;
when undefined_object then null;
end $$;

-- After creating your admin user in Authentication > Users, run this:
-- insert into public.manfess_admins (user_id)
-- select id from auth.users where email = 'YOUR_ADMIN_EMAIL';
