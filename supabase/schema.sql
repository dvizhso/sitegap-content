-- SiteGap Content — схема базы данных Supabase.
-- Выполнить в Supabase → SQL Editor → New query → Run.

create table if not exists public.records (
  id bigint generated always as identity primary key,
  slug text unique not null,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  category text not null default '',
  is_free boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists records_category_idx on public.records (category);
create index if not exists records_sort_idx on public.records (sort, id);

alter table public.records enable row level security;

-- Анонимный пользователь видит только помеченные как бесплатные записи.
-- Полный текст всё равно отдаёт серверная функция, не браузер.
drop policy if exists "public reads free records" on public.records;
create policy "public reads free records"
  on public.records for select
  using (is_free = true);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create table if not exists public.entitlements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('lifetime', 'subscription')),
  plan text,
  expires_at timestamptz,
  stripe_payment_intent text unique,
  stripe_subscription_id text unique,
  created_at timestamptz not null default now()
);

alter table public.entitlements enable row level security;

drop policy if exists "users read own entitlements" on public.entitlements;
create policy "users read own entitlements"
  on public.entitlements for select
  using (auth.uid() = user_id);
