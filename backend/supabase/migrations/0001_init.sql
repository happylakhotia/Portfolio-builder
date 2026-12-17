-- Folio / Portfolify Initial Schema
-- Enum, tables, triggers, RLS policies, storage bucket, realtime publication, view counter

create type resume_status as enum (
  'queued',
  'extracting',
  'parsing',
  'verifying',
  'building',
  'ready',
  'failed'
);

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  file_size int not null,
  file_hash text not null, -- sha256, for per-user dedupe
  page_count int,
  status resume_status not null default 'queued',
  error_code text,
  error_message text,
  raw_text text,
  extracted_links jsonb default '[]'::jsonb,
  parser text check (parser in ('llm', 'fallback')),
  llm_model text,
  timings jsonb default '{}'::jsonb, -- ms per stage
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index resumes_user_hash
  on public.resumes(user_id, file_hash)
  where status = 'ready';

create index resumes_status_updated_idx
  on public.resumes(status, updated_at);

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  data jsonb not null, -- validated Profile
  meta jsonb not null default '{}'::jsonb, -- warnings, unverified fields
  theme text not null default 'minimal',
  accent_color text default '#4f46e5',
  section_order text[] not null default array[
    'about',
    'experience',
    'projects',
    'skills',
    'education',
    'certifications',
    'achievements',
    'contact'
  ],
  hidden_sections text[] not null default '{}',
  slug text unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  is_published boolean not null default false,
  published_at timestamptz,
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index portfolios_user_idx on public.portfolios(user_id);
create index portfolios_slug_published_idx on public.portfolios(slug) where is_published = true;

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger resumes_set_updated_at
  before update on public.resumes
  for each row
  execute function public.set_updated_at();

create trigger portfolios_set_updated_at
  before update on public.portfolios
  for each row
  execute function public.set_updated_at();

-- Enable Row Level Security
alter table public.resumes enable row level security;
alter table public.portfolios enable row level security;

-- Resumes: strictly owned by auth.uid()
create policy "resumes_select_own"
  on public.resumes for select
  using (auth.uid() = user_id);

create policy "resumes_insert_own"
  on public.resumes for insert
  with check (auth.uid() = user_id);

create policy "resumes_update_own"
  on public.resumes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "resumes_delete_own"
  on public.resumes for delete
  using (auth.uid() = user_id);

-- Portfolios: owner full access + public read when published
create policy "portfolios_select_own"
  on public.portfolios for select
  using (auth.uid() = user_id);

create policy "portfolios_select_published"
  on public.portfolios for select
  using (is_published = true);

create policy "portfolios_insert_own"
  on public.portfolios for insert
  with check (auth.uid() = user_id);

create policy "portfolios_update_own"
  on public.portfolios for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "portfolios_delete_own"
  on public.portfolios for delete
  using (auth.uid() = user_id);

-- Public view-counter RPC (security definer so public visitors don't need update permission)
create or replace function public.increment_portfolio_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.portfolios
  set view_count = view_count + 1
  where slug = p_slug and is_published = true;
end;
$$;

grant execute on function public.increment_portfolio_view(text) to anon, authenticated;

-- Private storage bucket for uploaded PDF resumes
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

-- Storage policies: users may only access objects under resumes/<uid>/...
create policy "resumes_bucket_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "resumes_bucket_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "resumes_bucket_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "resumes_bucket_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Enable Realtime on public.resumes for live pipeline progress updates
alter publication supabase_realtime add table public.resumes;

