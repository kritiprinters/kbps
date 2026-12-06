-- KRITI BOOKS AND PRINTING SERVICES website schema
-- Run this in Supabase Dashboard > SQL Editor.
-- Create a PUBLIC storage bucket named site-media (or run the insert below).

create table if not exists public.site_content (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hero','about','service','gallery','logo','whatsapp')),
  title text not null default '',
  orientation text not null default 'landscape' check (orientation in ('portrait','landscape')),
  storage_path text not null unique,
  public_url text not null,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  phone text not null check (char_length(phone) between 5 and 20),
  email text,
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.admin_users enable row level security;
alter table public.site_media enable row level security;
alter table public.feedback enable row level security;

-- Admin verification helper. SECURITY DEFINER avoids RLS recursion on admin_users.
create or replace function public.is_kriti_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users au
    where au.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_kriti_admin() from public;
grant execute on function public.is_kriti_admin() to authenticated;

-- Public can read website content and media; only listed admins can change them.
drop policy if exists "Public read site content" on public.site_content;
create policy "Public read site content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "Admins manage site content" on public.site_content;
create policy "Admins manage site content" on public.site_content for all to authenticated using (public.is_kriti_admin()) with check (public.is_kriti_admin());

drop policy if exists "Public read site media" on public.site_media;
create policy "Public read site media" on public.site_media for select to anon, authenticated using (true);
drop policy if exists "Admins manage site media" on public.site_media;
create policy "Admins manage site media" on public.site_media for all to authenticated using (public.is_kriti_admin()) with check (public.is_kriti_admin());

-- Users can submit feedback without an account. Only admins can read/manage it.
drop policy if exists "Anyone can submit feedback" on public.feedback;
create policy "Anyone can submit feedback" on public.feedback for insert to anon, authenticated with check (
  char_length(name) between 1 and 100 and
  char_length(phone) between 5 and 20 and
  char_length(message) between 1 and 2000
);
drop policy if exists "Admins read feedback" on public.feedback;
create policy "Admins read feedback" on public.feedback for select to authenticated using (public.is_kriti_admin());
drop policy if exists "Admins manage feedback" on public.feedback;
create policy "Admins manage feedback" on public.feedback for delete to authenticated using (public.is_kriti_admin());

-- Storage bucket: public read for website assets; admin-only uploads/deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 52428800, array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','video/mp4','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 52428800,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public view KRITI media" on storage.objects;
create policy "Public view KRITI media" on storage.objects for select to anon, authenticated
using (bucket_id = 'site-media');

drop policy if exists "KRITI admins upload media" on storage.objects;
create policy "KRITI admins upload media" on storage.objects for insert to authenticated
with check (bucket_id = 'site-media' and public.is_kriti_admin());

drop policy if exists "KRITI admins update media" on storage.objects;
create policy "KRITI admins update media" on storage.objects for update to authenticated
using (bucket_id = 'site-media' and public.is_kriti_admin())
with check (bucket_id = 'site-media' and public.is_kriti_admin());

drop policy if exists "KRITI admins delete media" on storage.objects;
create policy "KRITI admins delete media" on storage.objects for delete to authenticated
using (bucket_id = 'site-media' and public.is_kriti_admin());

-- Default website text.
insert into public.site_content(key,value) values
('site_name','KRITI BOOKS AND PRINTING SERVICES'),
('hero_title','Ideas deserve beautiful print.'),
('hero_description','Your trusted partner for educational books, school publications and professional printing services.'),
('about_title','About KRITI'),
('about_text','KRITI BOOKS AND PRINTING SERVICES provides dependable printing and publishing solutions. From educational books and school publications to commercial printing and professional binding, we focus on quality, care and timely service.'),
('services_text','Practical printing and publishing solutions for schools, institutions and businesses.')
on conflict (key) do nothing;

-- ADMIN SETUP:
-- 1) In Supabase Dashboard > Authentication > Users, create/invite the admin user.
-- 2) Copy that user's UUID.
-- 3) Replace the UUID below and run this one statement:
-- insert into public.admin_users(user_id) values ('PASTE-AUTH-USER-UUID-HERE');
-- Never put a service_role key or database password in browser files.
