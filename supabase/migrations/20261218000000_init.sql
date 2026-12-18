-- Njaro Home VICOBA - initial database schema
-- Run this in the Supabase SQL editor (or apply with the Supabase migration tool).

create extension if not exists pgcrypto;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  group_id uuid references public.groups(id) on delete set null,
  full_name text not null default '',
  email text,
  phone text,
  role text not null default 'member',
  membership_no text unique,
  photo_url text,
  occupation text,
  emergency_contact_name text,
  emergency_contact_phone text,
  address text,
  joined_at timestamptz not null default now(),
  status text not null default 'active',
  language text not null default 'sw',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.group_details (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null unique references public.groups(id) on delete cascade,
  registration_no text,
  founded_date date,
  constitution_url text,
  constitution_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.member_extra (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.profiles(id) on delete cascade,
  gender text,
  date_of_birth date,
  village text,
  created_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  fund_type text not null default 'weekly',
  amount numeric not null default 0,
  period_label text,
  payment_method text default 'cash',
  notes text,
  recorded_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null default 0,
  interest_rate numeric not null default 10,
  total_repayable numeric not null default 0,
  amount_repaid numeric not null default 0,
  purpose text,
  guarantor1_id uuid references public.profiles(id) on delete set null,
  guarantor2_id uuid references public.profiles(id) on delete set null,
  term_months integer default 3,
  status text not null default 'pending',
  applied_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  due_date timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  amount numeric not null default 0,
  paid_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  agenda text,
  location text,
  meeting_date timestamptz not null,
  status text not null default 'scheduled',
  created_by uuid references public.profiles(id) on delete set null,
  minutes text,
  decisions text,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  present boolean not null default true,
  excuse text,
  created_at timestamptz not null default now(),
  unique (meeting_id, member_id)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  category text,
  amount numeric not null default 0,
  description text,
  recorded_by uuid references public.profiles(id) on delete set null,
  receipt_no text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.dividends (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null default 0,
  period_label text,
  distributed_by uuid references public.profiles(id) on delete set null,
  distributed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  message text,
  channels text[] default array['push'],
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  title text,
  message text,
  channel text default 'push',
  type text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text,
  action text,
  details text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  file_name text,
  file_url text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_group on public.profiles(group_id);
create index if not exists idx_contributions_group on public.contributions(group_id);
create index if not exists idx_contributions_member on public.contributions(member_id);
create index if not exists idx_loans_group on public.loans(group_id);
create index if not exists idx_loans_member on public.loans(member_id);
create index if not exists idx_meetings_group on public.meetings(group_id);
create index if not exists idx_transactions_group on public.transactions(group_id);
create index if not exists idx_notifications_member on public.notifications(member_id);
create index if not exists idx_dividends_group on public.dividends(group_id);

-- Row level security: only signed-in users can use the app tables.
do $$
declare
  t text;
begin
  foreach t in array array[
    'groups','profiles','group_details','member_extra','contributions','loans',
    'loan_payments','meetings','attendance','transactions','dividends',
    'announcements','notifications','audit_logs','documents'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "authenticated_all" on public.%I', t);
    execute format('create policy "authenticated_all" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Storage buckets used for member photos and group documents.
insert into storage.buckets (id, name, public)
values ('member-photos', 'member-photos', false), ('documents', 'documents', false)
on conflict (id) do nothing;

drop policy if exists "njaro_storage_read" on storage.objects;
create policy "njaro_storage_read" on storage.objects for select to authenticated
  using (bucket_id in ('member-photos', 'documents'));

drop policy if exists "njaro_storage_insert" on storage.objects;
create policy "njaro_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('member-photos', 'documents'));

drop policy if exists "njaro_storage_update" on storage.objects;
create policy "njaro_storage_update" on storage.objects for update to authenticated
  using (bucket_id in ('member-photos', 'documents'));

-- Default group used by the app (no demo people or transactions).
insert into public.groups (id, name, location)
values ('11111111-1111-1111-1111-111111111111', 'Njaro Home VICOBA', 'Njiro, Arusha')
on conflict (id) do nothing;
